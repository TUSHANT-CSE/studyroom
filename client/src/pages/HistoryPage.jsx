import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Flame,
  History,
  Medal,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Tag,
  Timer,
  Trophy,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/api';
import { WeeklyChart } from '../components/WeeklyChart';
import { Avatar, Button, EmptyState, ErrorState, Select, Skeleton, StatCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { buildWeeklyData, formatDate, formatDuration, formatWeekRange, getId, getSessionDate, getSessionMinutes, getSessionStartDate, getSessionStatus, isRoomMember, normalizeWeeklyData, pluralize } from '../utils/format';

function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportHistoryCsv(sessions, rooms) {
  const rows = sessions.map((session) => {
    const room = session.room && typeof session.room === 'object' ? session.room : rooms.find((item) => getId(item) === getId(session.room));
    const minutes = getSessionMinutes(session);
    return [
      getSessionStartDate(session),
      getSessionDate(session),
      room?.name || 'Study room',
      session.subject || session.currentSubject || 'General focus',
      minutes,
      formatDuration(minutes),
      getSessionStatus(session),
      session.mode || 'focus',
    ];
  });
  const header = ['Started at', 'Ended at', 'Room', 'Subject', 'Minutes', 'Duration', 'Status', 'Mode'];
  const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `studyroom-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function HistorySkeleton() {
  return (
    <div className="history-page page-container" aria-label="Loading study history">
      <div className="page-title-block"><Skeleton className="heading-skeleton" /><Skeleton className="subheading-skeleton" /></div>
      <div className="stats-grid history-summary-strip">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="stat-card-skeleton" />)}</div>
      <Skeleton className="history-chart-skeleton history-chart-skeleton-editorial" />
      <div className="history-reflection-grid"><Skeleton className="history-chart-skeleton" /><Skeleton className="history-chart-skeleton" /></div>
      <Skeleton className="history-list-skeleton" />
    </div>
  );
}

function SessionList({ sessions, rooms, filter, setFilter, onExport }) {
  const filtered = sessions.filter((session) => filter === 'all' || getSessionStatus(session) === filter);
  const filters = [
    { id: 'all', label: 'All sessions' },
    { id: 'completed', label: 'Completed' },
    { id: 'stopped', label: 'Stopped' },
  ];
  return (
    <section className="session-section glass-card" aria-labelledby="session-list-title">
      <header className="session-section-header">
        <div><span className="panel-kicker"><History size={15} aria-hidden="true" />Your timeline</span><h2 id="session-list-title">Focus sessions</h2><p className="session-list-note">Latest 50 sessions · summary totals use your complete history</p></div>
        <div className="session-section-tools">
          <div className="session-filters" role="group" aria-label="Filter sessions">
            {filters.map((item) => <button key={item.id} type="button" className={filter === item.id ? 'is-active' : ''} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}</button>)}
          </div>
          <Button variant="ghost" size="sm" onClick={onExport} disabled={!sessions.length} title="Export the latest 50 sessions as CSV"><Download size={15} aria-hidden="true" />Export CSV</Button>
        </div>
      </header>
      {filtered.length ? (
        <div className="session-table" role="table" aria-label="Study session history">
          <div className="session-table-head" role="row"><span role="columnheader">Session</span><span role="columnheader">Room</span><span role="columnheader">Subject</span><span role="columnheader">Duration</span><span role="columnheader">Status</span></div>
          {filtered.map((session) => {
            const room = session.room && typeof session.room === 'object' ? session.room : rooms.find((item) => getId(item) === getId(session.room));
            const status = getSessionStatus(session);
            return (
              <div className="session-row" role="row" key={session._id || session.id || `${getSessionDate(session)}-${session.subject}`}>
                <div className="session-date-cell" role="cell"><span className={`session-icon session-${status}`}>{status === 'completed' ? <CheckCircle2 size={17} aria-hidden="true" /> : <Clock3 size={17} aria-hidden="true" />}</span><div><strong>{formatDate(getSessionDate(session), { month: 'short', day: 'numeric' })}</strong><span>{formatDate(getSessionDate(session), { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</span></div></div>
                <div className="session-room-cell" role="cell"><strong>{room?.name || 'Study room'}</strong><span>{room?.isPublic === false ? 'Private' : 'Shared focus'}</span></div>
                <div className="session-subject-cell" role="cell">{session.subject || session.currentSubject || 'General focus'}</div>
                <div className="session-duration-cell" role="cell"><Timer size={15} aria-hidden="true" />{formatDuration(getSessionMinutes(session))}</div>
                <div role="cell"><span className={`session-status session-status-${status}`}>{status === 'completed' ? 'Completed' : status === 'stopped' ? 'Stopped' : status}</span></div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={CalendarDays} title={sessions.length ? 'No sessions in this view' : 'Your focus story starts here'} description={sessions.length ? 'Try another filter to see more of your study history.' : 'Complete a shared focus session and it will appear here with all your progress.'} action={!sessions.length ? <Button as={Link} to="/" variant="secondary">Find a study room<ArrowRight size={16} aria-hidden="true" /></Button> : null} />
      )}
    </section>
  );
}

function SessionReflections({ sessions, user }) {
  const storageKey = `studyroom:session-reflections:${getId(user) || 'guest'}`;
  const [entries, setEntries] = useState(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(storageKey) || '{}');
      return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
    } catch {
      return {};
    }
  });
  const tags = ['Deep work', 'Flow', 'Distracted', 'Review'];
  const completed = sessions.filter((session) => getSessionStatus(session) === 'completed').slice(0, 3);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(entries));
    } catch {
      return;
    }
  }, [entries, storageKey]);

  const updateEntry = (id, patch) => {
    setEntries((current) => ({ ...current, [id]: { note: '', tags: [], ...current[id], ...patch } }));
  };

  const toggleTag = (id, tag) => {
    const currentTags = entries[id]?.tags || [];
    updateEntry(id, { tags: currentTags.includes(tag) ? currentTags.filter((item) => item !== tag) : [...currentTags, tag] });
  };

  return (
    <section className="session-reflections glass-card" aria-labelledby="session-reflections-title">
      <header>
        <span className="insight-icon"><NotebookPen size={20} aria-hidden="true" /></span>
        <div><span className="panel-kicker">Private reflection</span><h2 id="session-reflections-title">Session reflections</h2><p>Capture what worked while it is still fresh.</p></div>
      </header>
      {completed.length ? (
        <ol className="reflection-list">
          {completed.map((session) => {
            const id = session._id || session.id || `${getSessionDate(session)}-${session.subject || 'focus'}`;
            const entry = entries[id] || { note: '', tags: [] };
            return (
              <li key={id}>
                <div className="reflection-session-meta">
                  <div><strong>{session.subject || session.currentSubject || 'General focus'}</strong><span>{formatDate(getSessionDate(session), { weekday: 'short', month: 'short', day: 'numeric' })}</span></div>
                  <b>{formatDuration(getSessionMinutes(session))}</b>
                </div>
                <label className="sr-only" htmlFor={`reflection-note-${id}`}>Reflection for {session.subject || 'this session'}</label>
                <input id={`reflection-note-${id}`} value={entry.note || ''} onChange={(event) => updateEntry(id, { note: event.target.value.slice(0, 180) })} placeholder="What helped you stay with it?" maxLength={180} />
                <div className="reflection-tags" role="group" aria-label="Quick reflection tags">
                  <Tag size={13} aria-hidden="true" />
                  {tags.map((tag) => <button key={tag} type="button" aria-pressed={(entry.tags || []).includes(tag)} className={(entry.tags || []).includes(tag) ? 'is-active' : ''} onClick={() => toggleTag(id, tag)}>{tag}</button>)}
                </div>
              </li>
            );
          })}
        </ol>
      ) : <EmptyState icon={NotebookPen} title="Your reflections start with a session" description="Complete a focus block, then add a note or a one-click tag here." />}
      <p className="reflection-privacy"><ShieldCheck size={13} aria-hidden="true" />Notes and tags stay in this browser.</p>
    </section>
  );
}

function HistoryLeaderboard({ room, entries, loading, error, onRetry }) {
  const { user } = useAuth();
  return (
    <section className="history-leaderboard glass-card" aria-labelledby="history-ranking-title">
      <header><span className="chart-icon"><Trophy size={17} aria-hidden="true" /></span><div><h3 id="history-ranking-title">Room rankings</h3><p>{room?.name || 'Select a room'}</p></div></header>
      {loading ? <div className="ranking-skeletons">{[1, 2, 3].map((item) => <Skeleton key={item} className="ranking-skeleton" />)}</div> : null}
      {error ? <ErrorState title="Rankings unavailable" description={error} onRetry={onRetry} /> : null}
      {!loading && !error && entries.length ? <ol className="history-ranking-list">{entries.slice(0, 8).map((entry, index) => {
        const person = entry.user && typeof entry.user === 'object' ? entry.user : { _id: entry.userId, name: entry.name || 'StudyRoom member', color: entry.color };
        const you = getId(person) === getId(user);
        const maxMinutes = Math.max(...entries.map((item) => Number(item.minutes) || 0), 1);
        return <li key={getId(person) || index} className={you ? 'is-you' : ''} style={{ '--rank-progress': `${Math.max(3, ((entry.minutes || 0) / maxMinutes) * 100)}%` }}><span className="ranking-bar" aria-hidden="true" /><span className={`rank-number rank-${index + 1}`}>{index < 3 ? <Medal size={16} aria-hidden="true" /> : index + 1}</span><Avatar user={person} size="sm" /><div><strong>{person.name || 'StudyRoom member'}{you ? <span className="you-badge">You</span> : null}</strong><span>{pluralize(entry.sessions || 0, 'session')}</span></div><b>{formatDuration(entry.minutes)}</b></li>;
      })}</ol> : null}
      {!loading && !error && !entries.length ? <EmptyState icon={Trophy} title="No rankings yet" description="Positive focus time from completed or stopped sessions builds this week’s leaderboard." /> : null}
    </section>
  );
}

export function HistoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({});
  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(() => searchParams.get('room') || '');
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [historyData, statsData, roomData] = await Promise.all([api.study.history(), api.study.stats(), api.rooms.list()]);
      setHistory(Array.isArray(historyData) ? historyData : []);
      setStats(statsData || {});
      setRooms(Array.isArray(roomData) ? roomData : []);
    } catch (err) {
      setError(err.message || 'Could not load your study history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!rooms.length) return;
    const requested = searchParams.get('room');
    const valid = rooms.find((room) => getId(room) === selectedRoomId);
    if (valid) return;
    const requestedRoom = rooms.find((room) => getId(room) === requested);
    const fallback = rooms.find((room) => isRoomMember(room, user)) || rooms[0];
    setSelectedRoomId(getId(requestedRoom || fallback));
  }, [rooms, selectedRoomId, searchParams, user]);

  const loadLeaderboard = useCallback(async () => {
    if (!selectedRoomId) {
      setLeaderboard([]);
      return;
    }
    setLeaderboardLoading(true);
    setLeaderboardError('');
    try {
      const data = await api.leaderboard.get(selectedRoomId);
      setLeaderboard(Array.isArray(data) ? data : []);
    } catch (err) {
      setLeaderboardError(err.message || 'Could not load room rankings.');
    } finally {
      setLeaderboardLoading(false);
    }
  }, [selectedRoomId]);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  const weekly = useMemo(() => (
    stats.weeklyDays?.length ? normalizeWeeklyData(stats.weeklyDays) : buildWeeklyData(history)
  ), [stats, history]);
  const weeklyMinutes = stats.weeklyMinutes ?? weekly.reduce((sum, day) => sum + day.minutes, 0);
  const bestDay = weekly.reduce((best, day) => day.minutes > best.minutes ? day : best, weekly[0] || { minutes: 0, label: '—' });
  const completedCount = stats.completedSessions ?? history.filter((session) => getSessionStatus(session) === 'completed').length;
  const selectedRoom = rooms.find((room) => getId(room) === selectedRoomId);
  const rankingRooms = rooms.filter((room) => isRoomMember(room, user) || room.isPublic);

  const changeRoom = (value) => {
    setSelectedRoomId(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set('room', value);
    else next.delete('room');
    setSearchParams(next, { replace: true });
  };

  const exportHistory = () => {
    try {
      exportHistoryCsv(history, rooms);
      toast.success(`Exported ${pluralize(history.length, 'session')} as CSV.`);
    } catch {
      toast.error('The history file could not be exported. Please try again.');
    }
  };

  if (loading) return <HistorySkeleton />;

  return (
    <div className="history-page page-container">
      <header className="page-title-block">
        <div><span className="eyebrow"><BarChart3 size={14} aria-hidden="true" />Progress, made visible</span><h1>Your focus <span>story.</span></h1><p>Every completed session is proof that you showed up. Here&apos;s how your week is taking shape.</p></div>
        <span className="history-date-chip"><CalendarDays size={16} aria-hidden="true" />{formatWeekRange(stats)} · Monday to Sunday</span>
      </header>

      {error ? <ErrorState description={error} onRetry={loadHistory} /> : null}

      <section className="stats-grid history-summary-strip" aria-label="All-time study statistics">
        <StatCard label="This week" value={formatDuration(stats.weeklyMinutes ?? weeklyMinutes)} detail={bestDay.minutes ? `${bestDay.label} was your strongest day` : 'Ready for your first session'} icon={Clock3} tone="accent" />
        <StatCard label="Completed sessions" value={completedCount} detail={`${pluralize(stats.stoppedSessions ?? 0, 'stopped session')} also counted as focus time`} icon={CheckCircle2} tone="teal" />
        <StatCard label="Current streak" value={`${stats.currentStreak ?? 0} ${Number(stats.currentStreak) === 1 ? 'day' : 'days'}`} detail={`${stats.longestStreak ?? 0} day personal best`} icon={Flame} tone="coral" />
        <StatCard label="All-time focus" value={formatDuration(stats.allTimeMinutes ?? history.reduce((sum, session) => sum + getSessionMinutes(session), 0))} detail={`${pluralize(stats.totalSessions ?? 0, 'finalized session')}`} icon={Timer} tone="violet" />
      </section>

      <WeeklyChart data={weekly} title="This week’s rhythm" description={`${formatWeekRange(stats)} · hover or focus a day to explore`} editorial />

      <div className="history-reflection-grid">
        <section className="focus-insight glass-card">
          <span className="insight-icon"><Sparkles size={22} aria-hidden="true" /></span>
          <span className="eyebrow">Focus insight</span>
          <h2>{weeklyMinutes ? 'Your effort is adding up.' : 'Start small. Stay consistent.'}</h2>
          <p>{weeklyMinutes ? `You have focused for ${formatDuration(weeklyMinutes)} this week${bestDay.minutes ? `, with ${bestDay.label} leading the way` : ''}. Protect the routine that is working.` : 'One focused session is enough to begin. Choose a room, set your subject, and let the shared timer hold the space.'}</p>
          <div className="insight-metric"><strong>{completedCount}</strong><span>completed {completedCount === 1 ? 'session' : 'sessions'} all time</span></div>
          <p className="insight-footnote">{stats.averageSessionMinutes ? `${formatDuration(stats.averageSessionMinutes)} average per finalized session · active timers are excluded` : 'Active timers are excluded until they finish.'}</p>
          <Button as={Link} to="/" variant="secondary" size="sm">Back to your rooms<ArrowRight size={15} aria-hidden="true" /></Button>
        </section>
        <SessionReflections sessions={history} user={user} />
      </div>

      <SessionList sessions={history} rooms={rooms} filter={filter} setFilter={setFilter} onExport={exportHistory} />

      <section className="history-ranking-section">
        <div className="history-ranking-heading"><div><span className="eyebrow"><Trophy size={14} aria-hidden="true" />Friendly momentum</span><h2>See how your room is growing.</h2></div>{rankingRooms.length ? <Select label="Ranking room" value={selectedRoomId} onChange={(event) => changeRoom(event.target.value)} className="ranking-room-select">{rankingRooms.map((room) => <option key={getId(room)} value={getId(room)}>{room.name}{room.isPublic ? '' : ' · Private'}</option>)}</Select> : null}</div>
        <HistoryLeaderboard room={selectedRoom} entries={leaderboard} loading={leaderboardLoading} error={leaderboardError} onRetry={loadLeaderboard} />
      </section>
    </div>
  );
}
