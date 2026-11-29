import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Copy,
  DoorOpen,
  Flame,
  Globe2,
  KeyRound,
  LockKeyhole,
  Plus,
  Radio,
  Sparkles,
  Target,
  Timer,
  Users,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/api';
import { WeeklyChart } from '../components/WeeklyChart';
import {
  Avatar,
  AvatarStack,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SectionHeading,
  Select,
  Skeleton,
  StatCard,
  Textarea,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { buildWeeklyData, formatDuration, formatWeekRange, getId, isRoomMember, isTimerRunning, normalizeWeeklyData, pluralize } from '../utils/format';

const dailyGoalOptions = [25, 45, 60, 90, 120, 180, 240, 300];

function RoomModal({ open, onClose, onCreated, initialTab = 'create', initialPrivate = false, initialFocusMinutes = 25 }) {
  const { toast } = useToast();
  const [tab, setTab] = useState(initialTab);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', description: '', isPublic: !initialPrivate, focusMinutes: initialFocusMinutes, breakMinutes: 5 });
  const [code, setCode] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setForm((current) => ({
      ...current,
      name: initialPrivate && !current.name ? 'Solo focus' : current.name,
      description: initialPrivate && !current.description ? 'A quiet personal block for deep work.' : current.description,
      isPublic: !initialPrivate,
      focusMinutes: initialFocusMinutes,
    }));
    setError('');
  }, [open, initialTab, initialPrivate, initialFocusMinutes]);

  const createRoom = async (event) => {
    event.preventDefault();
    if (form.name.trim().length < 3) {
      setError('Give your room a name with at least 3 characters.');
      return;
    }
    setCreating(true);
    setError('');
    try {
      const room = await api.rooms.create({
        name: form.name.trim(),
        description: form.description.trim(),
        isPublic: form.isPublic,
        focusMinutes: Number(form.focusMinutes),
        breakMinutes: Number(form.breakMinutes),
      });
      toast.success('Your room is ready. Invite your study crew.');
      onCreated(room);
    } catch (err) {
      setError(err.message || 'Could not create the room.');
    } finally {
      setCreating(false);
    }
  };

  const joinRoom = async (event) => {
    event.preventDefault();
    if (!code.trim()) {
      setError('Enter the invite code shared by your room host.');
      return;
    }
    setCreating(true);
    setError('');
    try {
      const room = await api.rooms.join({ code: code.trim().toUpperCase() });
      toast.success(`Joined ${room.name}.`);
      onCreated(room);
    } catch (err) {
      setError(err.message || 'That invite code could not be used.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={tab === 'create' ? 'Create a study room' : 'Join with an invite code'} description={tab === 'create' ? 'Set the intention. Your room will include chat, presence, and a shared timer.' : 'Enter the code from a room host to join their focus space.'} size="md">
      <div className="room-modal-tabs" role="group" aria-label="Room action">
        <button type="button" className={tab === 'create' ? 'is-active' : ''} aria-pressed={tab === 'create'} onClick={() => setTab('create')}><Plus size={16} aria-hidden="true" />Create room</button>
        <button type="button" className={tab === 'join' ? 'is-active' : ''} aria-pressed={tab === 'join'} onClick={() => setTab('join')}><KeyRound size={16} aria-hidden="true" />Join room</button>
      </div>
      {tab === 'create' ? (
        <form className="stack-form room-create-form" onSubmit={createRoom}>
          <Input label="Room name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Finals Sprint" required maxLength={60} autoFocus />
          <Textarea label="Description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="What are you working toward?" rows={3} maxLength={240} hint="Optional · helps members know the room's intention." />
          <label className="switch-row">
            <input type="checkbox" checked={form.isPublic} onChange={(event) => setForm((current) => ({ ...current, isPublic: event.target.checked }))} />
            <span className="switch-control" aria-hidden="true" />
            <span><strong>Public room</strong><small>{form.isPublic ? 'Anyone on StudyRoom can discover this room.' : 'Only people with your invite code can join.'}</small></span>
          </label>
          <div className="form-grid-two">
            <Input label="Focus length" type="number" min={5} max={120} value={form.focusMinutes} onChange={(event) => setForm((current) => ({ ...current, focusMinutes: event.target.value }))} suffix="min" required />
            <Input label="Break length" type="number" min={5} max={60} value={form.breakMinutes} onChange={(event) => setForm((current) => ({ ...current, breakMinutes: event.target.value }))} suffix="min" required />
          </div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <div className="modal-actions">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={creating}><Sparkles size={17} aria-hidden="true" />Create room</Button>
          </div>
        </form>
      ) : (
        <form className="stack-form" onSubmit={joinRoom}>
          <div className="invite-illustration"><KeyRound size={30} aria-hidden="true" /><span /><KeyRound size={22} aria-hidden="true" /></div>
          <Input label="Invite code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="e.g. FOCUS2" required autoFocus autoCapitalize="characters" autoComplete="off" hint="Codes are not case-sensitive." />
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <div className="modal-actions">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={creating}>Join room<ArrowRight size={17} aria-hidden="true" /></Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function RoomCard({ room, index }) {
  const { user } = useAuth();
  const host = room.host && typeof room.host === 'object' ? room.host : null;
  const member = isRoomMember(room, user);
  const running = isTimerRunning(room.timer);
  const onlineCount = Number(room.onlineCount || room.onlineMembers?.length || 0);
  return (
    <Link to={`/rooms/${room._id || room.id}`} className={`room-card glass-card ${running ? 'room-card-live' : ''}`} style={{ '--room-index': index }}>
      <div className="room-card-top">
        <span className={`room-visibility ${room.isPublic ? 'is-public' : 'is-private'}`}>
          {room.isPublic ? <Globe2 size={13} aria-hidden="true" /> : <LockKeyhole size={13} aria-hidden="true" />}
          {room.isPublic ? 'Public' : 'Private'}
        </span>
        {running ? <span className="room-live-badge"><span className="presence-dot" aria-hidden="true" />Focus live</span> : member ? <span className="room-member-badge"><CheckCircle2 size={13} aria-hidden="true" />Joined</span> : null}
      </div>
      <div className="room-card-body">
        <h3>{room.name}</h3>
        <p>{room.description || 'A quiet space for steady, meaningful progress.'}</p>
      </div>
      <div className="room-card-meta">
        <span><Timer size={15} aria-hidden="true" />{room.focusMinutes || 25} / {room.breakMinutes || 5} min</span>
        <span><Users size={15} aria-hidden="true" />{room.members?.length || 0} members · {onlineCount} online</span>
      </div>
      <div className="room-card-footer">
        <div className="room-host">
          <Avatar user={host || { name: room.hostName || 'Room host', color: room.hostColor }} size="xs" />
          <span>{getId(room.host) === getId(user) ? 'You host this room' : `Hosted by ${host?.name || room.hostName || 'a member'}`}</span>
        </div>
        {Array.isArray(room.members) && room.members.length ? <AvatarStack users={room.members.filter((item) => typeof item === 'object')} limit={3} size="xs" /> : <ArrowRight size={18} aria-hidden="true" />}
      </div>
    </Link>
  );
}

function DailyGoalCard({ todayMinutes, user, onStartSolo }) {
  const goalKey = `studyroom:daily-goal:${getId(user) || 'guest'}`;
  const goalOptions = dailyGoalOptions;
  const [goal, setGoal] = useState(() => {
    try {
      const stored = Number(window.localStorage.getItem(goalKey));
      return goalOptions.includes(stored) ? stored : 60;
    } catch {
      return 60;
    }
  });
  const progress = Math.min(100, Math.round((todayMinutes / goal) * 100));
  const remaining = Math.max(0, goal - todayMinutes);

  useEffect(() => {
    try {
      window.localStorage.setItem(goalKey, String(goal));
    } catch {
      return;
    }
  }, [goal, goalKey]);

  return (
    <section className="daily-goal-card glass-card dashboard-goal-card" aria-labelledby="daily-goal-title">
      <header>
        <span className="daily-goal-icon"><Target size={19} aria-hidden="true" /></span>
        <div><span className="panel-kicker">Daily momentum</span><h3 id="daily-goal-title">Today&apos;s focus goal</h3></div>
        <span className="goal-percentage">{progress}%</span>
      </header>
      <div className="daily-goal-body">
        <div className="daily-goal-ring" style={{ '--goal-progress': `${progress * 3.6}deg` }} role="progressbar" aria-label="Daily focus goal progress" aria-valuemin="0" aria-valuemax={goal} aria-valuenow={Math.min(todayMinutes, goal)}>
          <div><strong>{formatDuration(todayMinutes)}</strong><span>of {formatDuration(goal)}</span></div>
        </div>
        <div className="daily-goal-copy">
          <span>{remaining ? `${formatDuration(remaining)} left today` : 'Daily goal complete'}</span>
          <div className="goal-duration-options" role="group" aria-label="Quick focus duration">
            {[25, 45, 60].map((minutes) => (
              <button key={minutes} type="button" className={goal === minutes ? 'is-active' : ''} aria-pressed={goal === minutes} onClick={() => setGoal(minutes)}>{minutes}m</button>
            ))}
          </div>
          <label htmlFor="daily-goal-target">Custom goal<select id="daily-goal-target" value={goal} onChange={(event) => setGoal(Number(event.target.value))}>{goalOptions.map((minutes) => <option key={minutes} value={minutes}>{formatDuration(minutes)}</option>)}</select></label>
        </div>
      </div>
      <Button size="sm" className="solo-focus-button" onClick={() => onStartSolo(goal)}><Sparkles size={15} aria-hidden="true" />Start solo focus<ArrowRight size={15} aria-hidden="true" /></Button>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="dashboard-page page-container" aria-label="Loading dashboard">
      <div className="dashboard-heading"><div><Skeleton className="heading-skeleton" /><Skeleton className="subheading-skeleton" /></div><Skeleton className="button-skeleton" /></div>
      <div className="stats-grid">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="stat-card-skeleton" />)}</div>
      <Skeleton className="dashboard-hero-skeleton" />
      <SectionHeading eyebrow="Your spaces" title="Study rooms" />
      <div className="rooms-grid">{Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="room-card-skeleton" />)}</div>
    </div>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState([]);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [roomModalTab, setRoomModalTab] = useState('create');
  const [roomModalPrivate, setRoomModalPrivate] = useState(false);
  const [roomModalMinutes, setRoomModalMinutes] = useState(25);
  const [quickCode, setQuickCode] = useState('');
  const [joining, setJoining] = useState(false);
  const ritualKey = `studyroom:focus-ritual:${getId(user) || 'guest'}`;
  const [ritual, setRitual] = useState(() => {
    try {
      return window.localStorage.getItem(ritualKey) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(ritualKey, ritual);
    } catch {
      return;
    }
  }, [ritual, ritualKey]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [roomData, historyData, statsData] = await Promise.all([api.rooms.list(), api.study.history(), api.study.stats()]);
      setRooms(Array.isArray(roomData) ? roomData : []);
      setHistory(Array.isArray(historyData) ? historyData : []);
      setStats(statsData || {});
    } catch (err) {
      setError(err.message || 'Could not load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const tab = searchParams.get('create') === '1' ? 'create' : searchParams.get('join') === '1' ? 'join' : '';
    if (!tab) return;
    const minutes = Number(searchParams.get('minutes'));
    openRoomModal(tab, searchParams.get('private') === '1', dailyGoalOptions.includes(minutes) ? minutes : 25);
  }, [searchParams]);

  const weekly = useMemo(() => (
    stats?.weeklyDays?.length ? normalizeWeeklyData(stats.weeklyDays) : buildWeeklyData(history)
  ), [stats, history]);
  const weeklyMinutes = stats?.weeklyMinutes ?? weekly.reduce((sum, day) => sum + day.minutes, 0);
  const todayMinutes = weekly.find((day) => day.isToday)?.minutes || 0;
  const joinedRooms = rooms.filter((room) => isRoomMember(room, user));
  const heroRoom = joinedRooms.find((room) => isTimerRunning(room.timer)) || joinedRooms[0];

  const openRoomModal = (tab = 'create', privateRoom = false, minutes = 25) => {
    setRoomModalTab(tab);
    setRoomModalPrivate(privateRoom);
    setRoomModalMinutes(minutes);
    setRoomModalOpen(true);
  };

  const closeRoomModal = () => {
    setRoomModalOpen(false);
    const next = new URLSearchParams(searchParams);
    let changed = false;
    ['create', 'join', 'private', 'minutes'].forEach((key) => {
      if (next.has(key)) {
        next.delete(key);
        changed = true;
      }
    });
    if (changed) setSearchParams(next, { replace: true });
  };

  const handleCreated = (room) => {
    closeRoomModal();
    if (room?._id || room?.id) navigate(`/rooms/${room._id || room.id}`);
    else loadDashboard();
  };

  const quickJoin = async (event) => {
    event.preventDefault();
    if (!quickCode.trim()) return;
    setJoining(true);
    try {
      const room = await api.rooms.join({ code: quickCode.trim().toUpperCase() });
      toast.success(`Joined ${room.name}.`);
      navigate(`/rooms/${room._id || room.id}`);
    } catch (err) {
      toast.error(err.message || 'Could not join that room.');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="dashboard-page page-container">
      <header className="dashboard-heading">
        <div>
          <span className="eyebrow"><span className="presence-dot" aria-hidden="true" />{greeting()}, {user?.name?.split(' ')[0] || 'learner'}</span>
          <h1>Make today&apos;s focus <span>count.</span></h1>
          <p>Project ID · {user?.projectId} <span className="heading-separator">/</span> Your next productive session starts here.</p>
        </div>
        <Button onClick={() => openRoomModal()}><Plus size={18} aria-hidden="true" />Create a room</Button>
      </header>

      {error ? <ErrorState description={error} onRetry={loadDashboard} /> : null}

      <section className="stats-grid" aria-label="Study statistics">
        <StatCard label="This week" value={formatDuration(stats?.weeklyMinutes ?? weeklyMinutes)} detail="Completed + stopped focus" icon={Clock3} tone="accent" />
        <StatCard label="Completed sessions" value={stats?.completedSessions ?? history.filter((session) => ['completed', 'complete', 'finished'].includes(String(session.status).toLowerCase())).length} detail="Across all study rooms" icon={CheckCircle2} tone="teal" />
        <StatCard label="Current streak" value={`${stats?.currentStreak ?? 0} ${Number(stats?.currentStreak) === 1 ? 'day' : 'days'}`} detail={`${stats?.longestStreak ?? 0} day personal best`} icon={Flame} tone="coral" />
        <StatCard label="All-time focus" value={formatDuration(stats?.allTimeMinutes ?? history.reduce((sum, session) => sum + Number(session.minutes || session.durationMinutes || session.duration || 0), 0))} detail={`${pluralize(stats?.totalSessions ?? 0, 'finalized session')}`} icon={Timer} tone="violet" />
      </section>

      <div className="dashboard-bento-middle">
        {heroRoom ? (
          <section className={`dashboard-hero dashboard-featured glass-card ${isTimerRunning(heroRoom.timer) ? 'is-live' : ''}`}>
            <div className="dashboard-hero-glow" aria-hidden="true" />
            <div className="dashboard-hero-copy">
              <span className="hero-room-label"><Radio size={15} aria-hidden="true" />{isTimerRunning(heroRoom.timer) ? 'A focus session is live' : 'Your featured space'}</span>
              <h2>{heroRoom.name}</h2>
              <p>{heroRoom.description || 'Your shared space for focused work and steady progress.'}</p>
              <div className="hero-room-meta">
                <span><Users size={16} aria-hidden="true" />{pluralize(heroRoom.members?.length || 0, 'member')} · {heroRoom.onlineCount || 0} here now</span>
                <span><Timer size={16} aria-hidden="true" />{heroRoom.focusMinutes || 25} min focus</span>
                <span>{heroRoom.isPublic ? 'Public room' : 'Private room'}</span>
              </div>
              <Button as={Link} to={`/rooms/${heroRoom._id || heroRoom.id}`} variant="secondary">Rejoin room<ArrowRight size={17} aria-hidden="true" /></Button>
            </div>
            <div className="hero-timer-preview" aria-hidden="true">
              <div className="mini-timer-ring"><div><Timer size={22} /><strong>{isTimerRunning(heroRoom.timer) ? 'LIVE' : `${heroRoom.focusMinutes || 25}:00`}</strong><span>{isTimerRunning(heroRoom.timer) ? 'in sync' : 'ready when you are'}</span></div></div>
              <AvatarStack users={(heroRoom.onlineMembers || heroRoom.members || []).filter((member) => typeof member === 'object').slice(0, 4)} limit={4} size="sm" />
            </div>
          </section>
        ) : (
          <section className="dashboard-welcome dashboard-featured glass-card">
            <span className="welcome-icon"><DoorOpen size={27} aria-hidden="true" /></span>
            <div><h2>Your first room is the first step.</h2><p>Create a focused space or join a friend with their invite code.</p></div>
            <Button variant="secondary" onClick={() => openRoomModal()}>Create your first room<ArrowRight size={16} aria-hidden="true" /></Button>
          </section>
        )}
        <DailyGoalCard todayMinutes={todayMinutes} user={user} onStartSolo={(minutes) => openRoomModal('create', true, minutes)} />
      </div>

      <div className="dashboard-bento-bottom">
        <section className="rooms-section dashboard-spaces-card glass-card">
          <SectionHeading
            eyebrow="Your spaces"
            title="Study rooms"
            description={rooms.length ? `${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'} ready for your next session.` : 'Find your people and make some progress.'}
            action={<Button variant="ghost" size="sm" onClick={() => openRoomModal()}><Plus size={16} aria-hidden="true" />New room</Button>}
          />
          {rooms.length ? (
            <div className="rooms-grid">{rooms.map((room, index) => <RoomCard key={room._id || room.id} room={room} index={index} />)}</div>
          ) : (
            <EmptyState icon={DoorOpen} title="No rooms yet" description="Create a room for your next study session, or join one with an invite code." action={<div className="empty-actions"><Button onClick={() => openRoomModal()}><Plus size={16} aria-hidden="true" />Create room</Button><Button variant="secondary" onClick={() => openRoomModal('join')}>Join with code</Button></div>} />
          )}
          <div className="dashboard-invite-strip">
            <span className="quick-join-icon"><KeyRound size={19} aria-hidden="true" /></span>
            <div><strong>Have an invite code?</strong><span>Jump into a friend&apos;s focus room.</span></div>
            <form onSubmit={quickJoin} className="quick-join-form">
              <label className="sr-only" htmlFor="quick-join-code">Room invite code</label>
              <input id="quick-join-code" value={quickCode} onChange={(event) => setQuickCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="Enter code" autoComplete="off" />
              <Button type="submit" variant="secondary" loading={joining} disabled={!quickCode.trim()} aria-label="Join room with code"><ArrowRight size={18} aria-hidden="true" /></Button>
            </form>
          </div>
        </section>

        <aside className="dashboard-momentum">
          <WeeklyChart data={weekly} title="Your week in focus" description={`${formatWeekRange(stats)} · completed + stopped time`} compact />
          <section className="focus-ritual-card glass-card" aria-labelledby="focus-ritual-title">
            <span className="ritual-icon"><Sparkles size={20} aria-hidden="true" /></span>
            <div>
              <span className="panel-kicker">A small focus ritual</span>
              <h3 id="focus-ritual-title">What will you finish today?</h3>
              <label className="sr-only" htmlFor="focus-ritual-input">Today&apos;s focus intention</label>
              <input id="focus-ritual-input" value={ritual} onChange={(event) => setRitual(event.target.value.slice(0, 120))} placeholder="One clear outcome is enough…" maxLength={120} />
              <p>{ritual.trim() ? 'Intention saved on this device.' : 'Choose one clear outcome before you start.'}</p>
            </div>
          </section>
        </aside>
      </div>

      <RoomModal open={roomModalOpen} onClose={closeRoomModal} onCreated={handleCreated} initialTab={roomModalTab} initialPrivate={roomModalPrivate} initialFocusMinutes={roomModalMinutes} />
    </div>
  );
}
