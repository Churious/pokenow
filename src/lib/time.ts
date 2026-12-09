/**
 * Lightweight, dependency-free time-zone helpers built on Intl.DateTimeFormat.
 *
 * Why Intl instead of moment/luxon/date-fns-tz?
 *  - Zero bundle cost: the IANA tz database ships with every modern browser.
 *  - DST is resolved by the platform for the given instant, so "18:00 in London"
 *    is correct in both GMT and BST without any hard-coded offsets.
 */

import type { LocalClock } from '../types';

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/**
 * Creating Intl.DateTimeFormat instances is relatively expensive, and we tick
 * every second for 15+ zones — so formatters are cached per time zone.
 */
const clockFormatters = new Map<string, Intl.DateTimeFormat>();
const offsetFormatters = new Map<string, Intl.DateTimeFormat>();

function getClockFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = clockFormatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23', // 0–23; avoids the "24:00" quirk of hour12:false in some engines
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    clockFormatters.set(timeZone, fmt);
  }
  return fmt;
}

/** Returns the wall-clock time of `timeZone` at the instant `date`. */
export function getLocalClock(date: Date, timeZone: string): LocalClock {
  const parts = getClockFormatter(timeZone).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '0';

  const hour = Number(get('hour')) % 24; // defensive: never trust "24"
  const minute = Number(get('minute'));
  const second = Number(get('second'));
  const weekday = WEEKDAY_INDEX[get('weekday')] ?? 0;

  return {
    hour,
    minute,
    second,
    weekday,
    secondsOfDay: hour * 3600 + minute * 60 + second,
    ymd: `${get('year')}-${get('month')}-${get('day')}`,
  };
}

/** Returns true if `timeZone` is a valid IANA identifier in this runtime. */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** "GMT+9", "GMT-3", "GMT+5:30" — the current UTC offset label (DST-aware). */
export function getUtcOffsetLabel(date: Date, timeZone: string): string {
  let fmt = offsetFormatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' });
    offsetFormatters.set(timeZone, fmt);
  }
  return fmt.formatToParts(date).find((p) => p.type === 'timeZoneName')?.value ?? '';
}

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const zoneOffsetFormatters = new Map<string, Intl.DateTimeFormat>();

/** Offset of `timeZone` from UTC at `instant`, in minutes east of UTC (DST-aware). */
export function zoneOffsetMinutes(instant: number, timeZone: string): number {
  let f = zoneOffsetFormatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    zoneOffsetFormatters.set(timeZone, f);
  }
  const p = Object.fromEntries(f.formatToParts(instant).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - Math.floor(instant / 1000) * 1000) / MINUTE_MS);
}

/**
 * Instant of a local wall-clock time, passed as "the same digits in UTC" (e.g.
 * `Date.UTC(2026, 10, 21, 14, 0)` for 14:00 local on 21 Nov 2026). Two offset
 * lookups correct the first guess, which is enough for a DST change between the
 * guess and the answer. Times skipped by a spring-forward transition resolve to
 * the nearest existing local time.
 */
export function wallClockToInstant(wallMs: number, timeZone: string): number {
  let instant = wallMs - zoneOffsetMinutes(wallMs, timeZone) * MINUTE_MS;
  instant = wallMs - zoneOffsetMinutes(instant, timeZone) * MINUTE_MS;
  return instant;
}

/** Instant of a local wall-clock time ("YYYY-MM-DD" + seconds of day) in `timeZone`. */
export function localDateInstant(ymd: string, secondsOfDay: number, timeZone: string): number {
  const [year, month, day] = ymd.split('-').map(Number);
  return wallClockToInstant(Date.UTC(year, month - 1, day) + secondsOfDay * 1000, timeZone);
}

/**
 * The next instant (epoch ms) at which the local wall clock in `timeZone` reads
 * `hour:minute` on `weekday` (0 = Sunday; `null` = any day), never before `now`.
 *
 * Unlike subtracting seconds-of-day, this walks the local calendar and resolves
 * each candidate through the zone's real UTC offset, so countdowns are exact
 * across spring-forward (23 h day) and fall-back (25 h day) transitions and
 * across local date rollovers.
 */
export function nextWallClockInstant(
  now: Date,
  timeZone: string,
  hour: number,
  minute = 0,
  weekday: number | null = null,
): number {
  const clock = getLocalClock(now, timeZone);
  const targetSeconds = hour * 3600 + minute * 60;

  let days: number;
  if (weekday === null) {
    days = clock.secondsOfDay <= targetSeconds ? 0 : 1;
  } else {
    days = (weekday - clock.weekday + 7) % 7;
    if (days === 0 && clock.secondsOfDay > targetSeconds) days = 7;
  }

  const [year, month, day] = clock.ymd.split('-').map(Number);
  // The wall-clock date arithmetic is done in UTC on purpose: it is a calendar,
  // not an instant, so every day is exactly 24 h here.
  let wall = Date.UTC(year, month - 1, day + days) + targetSeconds * 1000;
  let instant = wallClockToInstant(wall, timeZone);

  // Guard against a candidate that resolves to the same second in the past (for
  // example a local time skipped by a spring-forward transition). One week is
  // enough for every recurrence we ask for.
  const nowSecond = Math.floor(now.getTime() / 1000);
  for (let i = 0; i < 8 && instant / 1000 < nowSecond; i++) {
    wall += DAY_MS;
    instant = wallClockToInstant(wall, timeZone);
  }
  return instant;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "18:04:09" */
export function formatClock(clock: LocalClock): string {
  return `${pad(clock.hour)}:${pad(clock.minute)}:${pad(clock.second)}`;
}

/** "18:04" — scheduled times where seconds are noise (routes, shared text). */
export function formatClockShort(clock: LocalClock): string {
  return `${pad(clock.hour)}:${pad(clock.minute)}`;
}

/** "Wed" */
export function formatWeekday(clock: LocalClock): string {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][clock.weekday];
}

/**
 * Compact countdown: "3h 07m", "12m 05s", "45s".
 * Seconds are only shown below one hour to keep the label short on mobile.
 */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${pad(m)}m`;
  if (m > 0) return `${m}m ${pad(sec)}s`;
  return `${sec}s`;
}

/** "06:07:00 UTC" — the reference instant shown in the header. */
export function formatUtc(date: Date): string {
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} UTC`;
}
