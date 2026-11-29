import { useEffect, useId, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatDuration } from '../utils/format';

function smoothPath(points) {
  if (!points.length) return '';
  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index];
    const middleX = (previous.x + point.x) / 2;
    return `${path} C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
}

export function WeeklyChart({ data = [], title = 'Weekly focus', description = 'Completed + stopped focus time, Monday to Sunday.', compact = false, editorial = false }) {
  const gradientId = `weekly-${useId().replace(/:/g, '')}`;
  const defaultIndex = Math.max(0, data.findIndex((day) => day.isToday));
  const [activeIndex, setActiveIndex] = useState(defaultIndex);
  const max = Math.max(...data.map((day) => Number(day.minutes) || 0), 60);
  const total = data.reduce((sum, day) => sum + (Number(day.minutes) || 0), 0);
  const completedTotal = data.reduce((sum, day) => sum + (Number(day.completedMinutes) || 0), 0);
  const stoppedTotal = data.reduce((sum, day) => sum + (Number(day.stoppedMinutes) || 0), 0);
  const width = 900;
  const height = 260;
  const left = 34;
  const right = 34;
  const top = 28;
  const bottom = 46;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const points = data.map((day, index) => ({
    x: left + (data.length === 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth),
    y: top + plotHeight - ((Number(day.minutes) || 0) / max) * plotHeight,
    day,
  }));
  const completedPoints = data.map((day, index) => ({
    x: points[index].x,
    y: top + plotHeight - ((Number(day.completedMinutes) || 0) / max) * plotHeight,
  }));
  const stoppedPoints = data.map((day, index) => ({
    x: points[index].x,
    y: top + plotHeight - ((Number(day.stoppedMinutes) || 0) / max) * plotHeight,
  }));
  const line = smoothPath(points);
  const completedLine = smoothPath(completedPoints);
  const stoppedLine = smoothPath(stoppedPoints);
  const area = points.length ? `${line} L ${points.at(-1).x} ${top + plotHeight} L ${points[0].x} ${top + plotHeight} Z` : '';
  const activePoint = points[activeIndex];
  const activeDay = activePoint?.day;

  useEffect(() => {
    setActiveIndex((current) => Math.min(Math.max(current, 0), Math.max(0, data.length - 1)));
  }, [data.length]);

  return (
    <section className={`weekly-chart glass-card ${compact ? 'weekly-chart-compact' : ''} ${editorial ? 'weekly-chart-editorial' : ''}`} aria-labelledby="weekly-chart-title">
      <header className="chart-header">
        <div>
          <span className="chart-icon"><BarChart3 size={17} aria-hidden="true" /></span>
          <div>
            <h3 id="weekly-chart-title">{title}</h3>
            <p>{description}</p>
          </div>
        </div>
        <strong>{formatDuration(total)}</strong>
      </header>
      <div
        className="chart-body"
        role="group"
        aria-label={`${title}. Hover or focus a day for completed and stopped minutes.`}
        onMouseLeave={() => setActiveIndex(defaultIndex)}
      >
        <svg className="weekly-chart-svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${gradientId}-line`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="var(--accent-2)" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((ratio) => (
            <line key={ratio} className="chart-grid-line" x1={left} x2={width - right} y1={top + plotHeight * ratio} y2={top + plotHeight * ratio} />
          ))}
          <path className="chart-area" d={area} fill={`url(#${gradientId})`} />
          <path className="chart-line" d={line} fill="none" stroke={`url(#${gradientId}-line)`} opacity="0.28" />
          <path className="chart-completed-line" d={completedLine} fill="none" />
          <path className="chart-stopped-line" d={stoppedLine} fill="none" />
          {activePoint ? <line className="chart-scrub-line" x1={activePoint.x} x2={activePoint.x} y1={top - 8} y2={top + plotHeight} /> : null}
          {points.map(({ x, y, day }, index) => (
            <g
              key={day.key || day.label || index}
              className={`chart-point ${day.isToday ? 'is-today' : ''} ${activeIndex === index ? 'is-active' : ''}`}
              style={{ '--point-delay': `${300 + index * 80}ms` }}
              tabIndex={0}
              role="button"
              aria-label={`${day.label}: ${formatDuration(day.minutes)} total, ${formatDuration(day.completedMinutes || 0)} completed, ${formatDuration(day.stoppedMinutes || 0)} stopped`}
              onMouseEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
              onClick={() => setActiveIndex(index)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setActiveIndex(index);
                }
              }}
            >
              <rect className="chart-point-hit" x={x - plotWidth / Math.max(data.length - 1, 1) * 0.42} y={top - 12} width={plotWidth / Math.max(data.length - 1, 1) * 0.84} height={plotHeight + 38} />
              <title>{`${day.label}: ${formatDuration(day.minutes)} total · ${formatDuration(day.completedMinutes || 0)} completed · ${formatDuration(day.stoppedMinutes || 0)} stopped`}</title>
              <circle className="chart-point-halo" cx={x} cy={y} r="10" />
              <circle className="chart-point-dot" cx={x} cy={y} r="4.5" />
            </g>
          ))}
          {data.map((day, index) => (
            <text key={`label-${day.key || day.label || index}`} className={`chart-svg-label ${day.isToday ? 'is-today' : ''}`} x={points[index]?.x || 0} y={height - 10} textAnchor="middle">{day.shortLabel || day.label}</text>
          ))}
        </svg>
        <div className="chart-axis-labels" aria-hidden="true"><span>{formatDuration(max)}</span><span>0m</span></div>
        {activeDay && total > 0 ? (
          <div className="chart-hover-card" style={{ left: `${Math.min(88, Math.max(12, (activePoint.x / width) * 100))}%`, top: `${Math.max(15, (activePoint.y / height) * 100)}%` }} aria-live="polite">
            <strong>{activeDay.label}{activeDay.isToday ? ' · Today' : ''}</strong>
            <span>{formatDuration(activeDay.minutes)} total</span>
            <small><i className="is-completed" aria-hidden="true" />{formatDuration(activeDay.completedMinutes || 0)} completed</small>
            <small><i className="is-stopped" aria-hidden="true" />{formatDuration(activeDay.stoppedMinutes || 0)} stopped</small>
          </div>
        ) : null}
        {total === 0 ? <div className="chart-empty"><span>Your first focused session starts the story.</span></div> : null}
      </div>
      <div className="chart-legend">
        <span><i className="legend-completed" aria-hidden="true" />Completed · {formatDuration(completedTotal)}</span>
        <span><i className="legend-stopped" aria-hidden="true" />Stopped · {formatDuration(stoppedTotal)}</span>
      </div>
    </section>
  );
}
