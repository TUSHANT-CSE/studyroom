export function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function initials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';
}

export function formatDuration(minutes) {
  const value = Math.max(0, Math.round(Number(minutes) || 0));
  if (value < 60) return `${value}m`;
  const hours = Math.floor(value / 60);
  const remainder = value % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export function formatClock(totalSeconds) {
  const value = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  const date = toDate(value);
  return date ? new Intl.DateTimeFormat('en', options).format(date) : '—';
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return '—';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  const time = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(date);
  if (sameDay(date, today)) return `Today, ${time}`;
  if (sameDay(date, yesterday)) return `Yesterday, ${time}`;
  return `${formatDate(date)}, ${time}`;
}

export function formatRelativeTime(value) {
  const date = toDate(value);
  if (!date) return '';
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const ranges = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [7, 'day'],
  ];
  let amount = seconds;
  for (const [limit, unit] of ranges) {
    if (Math.abs(amount) < limit) return formatter.format(Math.round(amount), unit);
    amount /= limit;
  }
  return formatDate(date, { month: 'short', day: 'numeric' });
}

export function getSessionMinutes(session = {}) {
  if (session.durationSeconds !== undefined) return Math.max(0, Math.round(Number(session.durationSeconds) / 60));
  const raw = session.minutes ?? session.durationMinutes ?? session.focusMinutes ?? session.duration ?? 0;
  const value = Number(raw) || 0;
  return value > 0 ? Math.round(value) : 0;
}

export function getSessionDate(session = {}) {
  return session.completedAt || session.endedAt || session.createdAt || session.startedAt || session.date;
}

export function getSessionStartDate(session = {}) {
  return session.startedAt || session.date || session.createdAt || getSessionDate(session);
}

export function getSessionStatus(session = {}) {
  const status = String(session.status || '').toLowerCase();
  if (['complete', 'completed', 'finished'].includes(status)) return 'completed';
  if (['cancelled', 'canceled', 'stopped', 'abandoned'].includes(status)) return 'stopped';
  if (['focus', 'focusing', 'active', 'running'].includes(status)) return 'active';
  return status || 'completed';
}

export function startOfWeek(value = new Date()) {
  const date = toDate(value) || new Date();
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  return result;
}

export function buildWeeklyData(sessions = []) {
  const start = startOfWeek();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      key: date.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date),
      shortLabel: new Intl.DateTimeFormat('en', { weekday: 'narrow' }).format(date),
      date,
      minutes: 0,
      completedMinutes: 0,
      stoppedMinutes: 0,
      sessions: 0,
      isToday: date.toDateString() === new Date().toDateString(),
    };
  });

  sessions.forEach((session) => {
    if (!['completed', 'stopped'].includes(getSessionStatus(session))) return;
    const date = toDate(getSessionStartDate(session));
    if (!date) return;
    const day = days.find((item) => item.date.toDateString() === date.toDateString());
    if (day) {
      const minutes = getSessionMinutes(session);
      const status = getSessionStatus(session);
      day.minutes += minutes;
      day.sessions += 1;
      if (status === 'completed') day.completedMinutes += minutes;
      if (status === 'stopped') day.stoppedMinutes += minutes;
    }
  });

  return days;
}

export function normalizeWeeklyData(days = []) {
  return days.map((day) => {
    const date = toDate(day.date ? `${day.date}T12:00:00` : day.key) || new Date();
    return {
      ...day,
      key: day.date || day.key || date.toISOString().slice(0, 10),
      date,
      label: new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date),
      shortLabel: new Intl.DateTimeFormat('en', { weekday: 'narrow' }).format(date),
      isToday: day.isToday ?? date.toDateString() === new Date().toDateString()
    };
  });
}

export function formatWeekRange(stats) {
  if (!stats?.weekStartKey || !stats?.weekLastDayKey) return 'Monday to Sunday';
  const start = toDate(`${stats.weekStartKey}T12:00:00`);
  const end = toDate(`${stats.weekLastDayKey}T12:00:00`);
  const sameMonth = start?.getMonth() === end?.getMonth();
  return `${formatDate(start, { month: 'short', day: 'numeric' })} – ${formatDate(end, sameMonth ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`;
}

export function getId(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return String(value._id || value.id || value.userId || '');
}

export function isRoomMember(room, user) {
  if (!room || !user) return false;
  const userId = getId(user);
  if (getId(room.host) === userId) return true;
  return Array.isArray(room.members) && room.members.some((member) => getId(member) === userId);
}

export function isTimerRunning(timer) {
  if (!timer) return false;
  return timer.active === true || timer.isRunning === true || timer.status === 'running' || (Boolean(timer.endsAt) && timer.status !== 'stopped' && timer.isRunning !== false);
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
