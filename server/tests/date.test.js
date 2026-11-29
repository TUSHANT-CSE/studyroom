import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.APP_TIMEZONE = 'Asia/Kolkata';

const {
  addCalendarDays,
  calculateLongestStreak,
  calculateStreak,
  localDateKey,
  startOfWeek,
  weekInfo,
  zonedCalendarTime
} = await import('../src/utils/date.js');

test('calendar helpers align Monday weeks and streak dates to the configured timezone', () => {
  const mondayInIndia = new Date('2026-11-29T18:30:00.000Z');
  assert.equal(localDateKey(mondayInIndia, 'Asia/Kolkata'), '2026-11-30');
  assert.equal(startOfWeek(mondayInIndia, 'Asia/Kolkata').toISOString(), '2026-11-29T18:30:00.000Z');

  const info = weekInfo(mondayInIndia, 'Asia/Kolkata');
  assert.equal(info.weekStartKey, '2026-11-30');
  assert.equal(info.weekLastDayKey, '2026-12-06');
  assert.equal(info.weekEnd.toISOString(), '2026-12-06T18:30:00.000Z');
  assert.equal(zonedCalendarTime('2026-11-30', 9, 15, 'Asia/Kolkata').toISOString(), '2026-11-30T03:45:00.000Z');
  assert.equal(addCalendarDays('2026-03-01', -1), '2026-02-28');
});

test('streaks accept yesterday but ignore missing days and find the longest run', () => {
  const now = new Date('2026-11-29T12:00:00.000Z');
  const timeZone = 'Asia/Kolkata';
  assert.equal(calculateStreak(['2026-11-27', '2026-11-28'], now, timeZone), 2);
  assert.equal(calculateStreak(['2026-11-28'], now, timeZone), 1);
  assert.equal(calculateStreak(['2026-11-26'], now, timeZone), 0);
  assert.equal(calculateLongestStreak(['2026-11-20', '2026-11-21', '2026-11-23', '2026-11-24', '2026-11-25']), 3);
});
