/**
 * Countdowns to recurring local-time events at a hotspot.
 *
 *  - Golden hour: every day 18:00–19:00 local
 *  - Raid Hour:   Wednesdays 18:00–19:00 local
 *  - Spotlight Hour: Thursdays 18:00–19:00 local (Tuesdays until June 2026)
 *
 * Two variants: `nextGoldenWindow` works on a wall-clock snapshot (kept for
 * callers that already have one) and `nextGoldenWindowAt` resolves the real
 * instants through the IANA zone, so it stays exact on DST transition days.
 */

import type { LocalClock } from '../types';
import { getLocalClock, localDateInstant, nextWallClockInstant } from './time';
import { WINDOWS } from './scoring';

const DAY = 86400;

export type EventTiming = { live: true; secondsLeft: number } | { live: false; secondsUntil: number };

/**
 * Next occurrence of the 18:00–19:00 window on `weekday` (0 = Sun … 6 = Sat),
 * or on any day when `weekday` is null.
 */
export function nextGoldenWindow(clock: LocalClock, weekday: number | null): EventTiming {
  const sod = clock.secondsOfDay;
  const { start, end } = WINDOWS.golden;
  const todayMatches = weekday === null || clock.weekday === weekday;

  if (todayMatches && sod >= start && sod < end) return { live: true, secondsLeft: end - sod };

  let days: number;
  if (weekday === null) {
    days = sod < start ? 0 : 1;
  } else {
    days = (weekday - clock.weekday + 7) % 7;
    if (days === 0 && sod >= start) days = 7;
  }
  return { live: false, secondsUntil: days * DAY + start - sod };
}

/**
 * DST-exact version of `nextGoldenWindow`: countdowns are measured between real
 * instants in `timeZone`, so a 23 h spring-forward day or a 25 h fall-back day
 * does not shift them by an hour.
 */
export function nextGoldenWindowAt(now: Date, timeZone: string, weekday: number | null): EventTiming {
  const clock = getLocalClock(now, timeZone);
  const { start, end } = WINDOWS.golden;
  const todayMatches = weekday === null || clock.weekday === weekday;

  if (todayMatches && clock.secondsOfDay >= start && clock.secondsOfDay < end) {
    const endAt = localDateInstant(clock.ymd, end, timeZone);
    return { live: true, secondsLeft: Math.max(0, Math.round((endAt - now.getTime()) / 1000)) };
  }

  const startAt = nextWallClockInstant(now, timeZone, Math.floor(start / 3600), 0, weekday);
  return { live: false, secondsUntil: Math.max(0, Math.round((startAt - now.getTime()) / 1000)) };
}
