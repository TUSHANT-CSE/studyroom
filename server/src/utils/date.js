import { env } from '../config/env.js';

const partsCache = new Map();

function formatterFor(timeZone) {
  if (!partsCache.has(timeZone)) {
    partsCache.set(timeZone, new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }));
  }
  return partsCache.get(timeZone);
}

function zonedParts(date, timeZone) {
  const values = {};
  for (const part of formatterFor(timeZone).formatToParts(date)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  return values;
}

function calendarKey(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function keyAsUtcDate(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function localDateKey(date = new Date(), timeZone = env.appTimeZone) {
  const parts = zonedParts(date, timeZone);
  return calendarKey(parts.year, parts.month, parts.day);
}

export function addCalendarDays(key, amount) {
  const date = keyAsUtcDate(key);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function zonedCalendarTime(key, hour = 0, minute = 0, timeZone = env.appTimeZone) {
  const desired = keyAsUtcDate(key);
  desired.setUTCHours(hour, minute, 0, 0);
  let instant = desired.getTime();
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = zonedParts(new Date(instant), timeZone);
    const represented = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    const correction = desired.getTime() - represented;
    if (correction === 0) break;
    instant += correction;
  }
  return new Date(instant);
}

export function startOfWeek(date = new Date(), timeZone = env.appTimeZone) {
  const todayKey = localDateKey(date, timeZone);
  const weekday = keyAsUtcDate(todayKey).getUTCDay();
  const mondayKey = addCalendarDays(todayKey, weekday === 0 ? -6 : 1 - weekday);
  return zonedCalendarTime(mondayKey, 0, 0, timeZone);
}

export function weekInfo(date = new Date(), timeZone = env.appTimeZone) {
  const weekStart = startOfWeek(date, timeZone);
  const weekStartKey = localDateKey(weekStart, timeZone);
  const todayKey = localDateKey(date, timeZone);
  const days = Array.from({ length: 7 }, (_, index) => addCalendarDays(weekStartKey, index));
  return {
    weekStart,
    weekEnd: zonedCalendarTime(addCalendarDays(weekStartKey, 7), 0, 0, timeZone),
    weekStartKey,
    weekLastDayKey: days[6],
    todayKey,
    days
  };
}

export function calculateStreak(dateKeys, now = new Date(), timeZone = env.appTimeZone) {
  const dates = new Set(dateKeys.filter(Boolean));
  const todayKey = localDateKey(now, timeZone);
  let cursor = dates.has(todayKey) ? todayKey : addCalendarDays(todayKey, -1);
  if (!dates.has(cursor)) return 0;
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addCalendarDays(cursor, -1);
  }
  return streak;
}

export function calculateLongestStreak(dateKeys) {
  const dates = [...new Set(dateKeys.filter(Boolean))].sort();
  let longest = 0;
  let current = 0;
  let previous = null;
  for (const key of dates) {
    current = previous && addCalendarDays(previous, 1) === key ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = key;
  }
  return longest;
}
