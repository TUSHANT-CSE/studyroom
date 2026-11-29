import { NebulaCanvas } from './NebulaCanvas';

const particles = [
  ['6%', '18%', 3, '-2s', '15s', '18px', '-24px'],
  ['14%', '68%', 2, '-8s', '18s', '-14px', '-30px'],
  ['22%', '34%', 2, '-4s', '13s', '22px', '16px'],
  ['31%', '82%', 3, '-11s', '17s', '16px', '-20px'],
  ['38%', '12%', 2, '-6s', '14s', '-20px', '26px'],
  ['46%', '58%', 3, '-1s', '19s', '24px', '-18px'],
  ['54%', '26%', 2, '-9s', '16s', '-16px', '-28px'],
  ['61%', '76%', 3, '-5s', '14s', '18px', '22px'],
  ['69%', '16%', 2, '-12s', '18s', '-22px', '18px'],
  ['76%', '48%', 3, '-3s', '15s', '20px', '-24px'],
  ['84%', '72%', 2, '-7s', '17s', '-18px', '-16px'],
  ['92%', '28%', 3, '-10s', '20s', '14px', '28px'],
];

export function AmbientStage() {
  return (
    <div className="ambient-stage" aria-hidden="true">
      <div className="ambient-screenshot" />
      <NebulaCanvas />
      <div className="ambient-grid" />
      <div className="ambient-orb ambient-orb-one" />
      <div className="ambient-orb ambient-orb-two" />
      <div className="ambient-orb ambient-orb-three" />
      <div className="ambient-ribbon" />
      <div className="ambient-particles">
        {particles.map(([x, y, size, delay, duration, driftX, driftY], index) => (
          <i
            key={index}
            style={{
              '--x': x,
              '--y': y,
              '--size': `${size}px`,
              '--delay': delay,
              '--duration': duration,
              '--drift-x': driftX,
              '--drift-y': driftY,
            }}
          />
        ))}
      </div>
      <div className="ambient-wordmark">
        <span>STUDY TOGETHER&nbsp; · &nbsp;FOCUS TOGETHER&nbsp; · &nbsp;</span>
        <span>STUDY TOGETHER&nbsp; · &nbsp;FOCUS TOGETHER&nbsp; · &nbsp;</span>
      </div>
      <div className="ambient-vignette" />
      <div className="ambient-grain" />
    </div>
  );
}
