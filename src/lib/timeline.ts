/**
 * Global raid timeline + per-hotspot 24-hour window model. Pure, no React.
 *
 * Everything here is derived from two facts PokeNow actually has:
 *  1. the community event feed (lib/schedule.ts), and
 *  2. each hotspot's IANA time zone.
 *
 * There is deliberately no player-count, crowd or "activity" data: PokeNow does
 * not measure live player volume. The day model is labelled `isModelOnly` so the
 * UI can say so explicitly. Bands are local-time schedule/estimate windows, not
 * observed activity curves.
 */

import type { Hotspot } from '../types';
import {
  eventStatuses,
  instantIn,
  isLocalTime,
  zoneOffsetMinutes,
  type GoEvent,
  type GoEventKind,
} from './schedule';
import { formatClockShort, getLocalClock, getUtcOffsetLabel } from './time';

/** Timeline looks this far ahead (active-now events are always kept). */
export const TIMELINE_HORIZON_DAYS = 14;
const HORIZON_MS = TIMELINE_HORIZON_DAYS * 86_400_000;

/** Long multi-day boss rotations belong in the boss list, not a time wave. */
export type TimelineKind = Exclude<GoEventKind, 'raid-bosses'>;

/** Event phase for the visitor's own zone. */
export type TimelinePhase = 'live' | 'upcoming' | 'elsewhere';

/** Phase of one event within one time-zone wave. */
export type WavePhase = 'live' | 'upcoming' | 'ended';

/** A day interval in local minutes: [startMinute, endMinute). */
export interface MinuteWindow {
  startMinute: number;
  endMinute: number;
}

/** 11:00–20:00 local-time estimate. */
export const ESTIMATED_PEAK: MinuteWindow = { startMinute: 11 * 60, endMinute: 20 * 60 };
/** 18:00–19:00 local-time estimate (Raid Hour / Spotlight Hour / golden hour). */
export const ESTIMATED_EVENING: MinuteWindow = { startMinute: 18 * 60, endMinute: 19 * 60 };

const MINUTES_PER_DAY = 24 * 60;

/** Minutes from `origin` ms, clamped to one day (for clipped bar windows). */
const minuteOffset = (ms: number, origin: number): number =>
  Math.min(MINUTES_PER_DAY, Math.max(0, Math.round((ms - origin) / 60_000)));

/** Hotspots sharing the current UTC offset, earliest local clock first. */
export interface TimeZoneWave {
  /** Current UTC offset in minutes east of UTC. */
  offsetMinutes: number;
  /** DST-aware label, e.g. "GMT+9". */
  offsetLabel: string;
  /** Representative IANA zone for the wave (all members share the offset now). */
  sampleTimeZone: string;
  /** Current local clock in the wave, "HH:MM". */
  localTimeLabel: string;
  hotspots: Hotspot[];
}

/** One event's activation inside one time-zone wave. */
export interface TimelineWave {
  offsetMinutes: number;
  offsetLabel: string;
  sampleTimeZone: string;
  /** Unique city names in this wave, for compact labels. */
  cities: string[];
  hotspots: Hotspot[];
  /** Start/end instant of the event in this wave (epoch ms). */
  startsAt: number;
  endsAt: number;
  /** Local wall clock in this wave, "HH:MM". */
  localStartLabel: string;
  localEndLabel: string;
  phase: WavePhase;
  /** Seconds until this wave opens (only for `upcoming`). */
  secondsUntil?: number;
}

/** One feed event, projected across all hotspot waves. */
export interface TimelineEntry {
  event: GoEvent;
  kind: TimelineKind;
  /** True when the feed time carries a `Z`: one instant worldwide, all waves at once. */
  isGlobal: boolean;
  /** Start/end in the visitor's zone (epoch ms). */
  startsAt: number;
  endsAt: number;
  /** UTC reference, "HH:MM UTC". */
  startUtcLabel: string;
  endUtcLabel: string;
  /** Visitor's own wall clock, "HH:MM". */
  startLabel: string;
  endLabel: string;
  /** Visitor-zone phase. */
  phase: TimelinePhase;
  waves: TimelineWave[];
  /** Soonest wave that has not opened yet. */
  nextWave?: { offsetLabel: string; cities: string[]; secondsUntil: number };
}

/** A scheduled event window clipped to a hotspot's local day. */
export interface DayScheduledEvent {
  id: string;
  kind: GoEventKind;
  name: string;
  /** Clipped to [0, 1440): midnight boundaries are 0 / 1440. */
  startMinute: number;
  endMinute: number;
  startLabel: string;
  endLabel: string;
  isLive: boolean;
  /** Exact instants, so the UI can convert them into the visitor's zone. */
  startsAtMs: number;
  endsAtMs: number;
}

/** Everything HotspotWindowBar needs for one hotspot's local day. */
export interface DayWindowModel {
  /** The hotspot's local calendar date, "YYYY-MM-DD". */
  localYmd: string;
  /** Local minutes since midnight, 0–1439. */
  currentMinute: number;
  /** DST-aware offset label, e.g. "GMT+9". */
  offsetLabel: string;
  estimatedPeak: MinuteWindow;
  estimatedEvening: MinuteWindow;
  /** Real scheduled windows overlapping this local day (feed only). */
  scheduledEvents: DayScheduledEvent[];
  /** Next (or currently live) scheduled event at this hotspot. */
  nextScheduledEvent: { name: string; kind: GoEventKind; startsAtMs: number; secondsUntil: number } | null;
  /** Always true: this is a schedule/local-time model, never measured player volume. */
  isModelOnly: true;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "HH:MM" of an instant in a zone. */
function clockIn(ms: number, timeZone: string): string {
  return formatClockShort(getLocalClock(new Date(ms), timeZone));
}

/** "HH:MM UTC" of an instant. */
function utcClock(ms: number): string {
  const d = new Date(ms);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

/** Minutes since local midnight for an instant in a zone, 0–1439. */
function minuteOfDay(ms: number, timeZone: string): number {
  const c = getLocalClock(new Date(ms), timeZone);
  return c.hour * 60 + c.minute;
}

/** "YYYY-MM-DD" plus `days` calendar days (UTC arithmetic on the date parts). */
function addDays(ymd: string, days: number): string {
  const d = new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10)));
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Group hotspots by their current UTC offset. One wave = one local clock, so
 * Auckland (UTC+13/+12 in summer) comes first and the Americas come last.
 * Groups change automatically across DST transitions because the offset is
 * re-read from `Intl` for `now`.
 */
export function groupHotspotsByOffset(hotspots: readonly Hotspot[], now: Date): TimeZoneWave[] {
  const t = now.getTime();
  const groups = new Map<number, Hotspot[]>();

  for (const hotspot of hotspots) {
    const offset = zoneOffsetMinutes(t, hotspot.timeZone);
    const list = groups.get(offset);
    if (list) list.push(hotspot);
    else groups.set(offset, [hotspot]);
  }

  const waves: TimeZoneWave[] = [];
  for (const [offsetMinutes, spots] of groups) {
    const sorted = [...spots].sort((a, b) => a.city.localeCompare(b.city) || a.id.localeCompare(b.id));
    const sample = sorted[0];
    waves.push({
      offsetMinutes,
      offsetLabel: getUtcOffsetLabel(now, sample.timeZone),
      sampleTimeZone: sample.timeZone,
      localTimeLabel: clockIn(t, sample.timeZone),
      hotspots: sorted,
    });
  }

  // Earliest local time first: larger offset east of UTC = further into the day.
  return waves.sort((a, b) => b.offsetMinutes - a.offsetMinutes || a.sampleTimeZone.localeCompare(b.sampleTimeZone));
}

/**
 * Project feed events into visitor-local instants and per-wave activation.
 *
 * - `raid-bosses` rotations are always dropped (multi-day, no useful wave).
 * - Local-time events (feed time without `Z`) start at the same wall clock in
 *   every zone, so they sweep east → west. Global events (`Z`) activate in every
 *   wave at the same instant.
 * - Only events live now or starting within `TIMELINE_HORIZON_DAYS` are kept.
 */
export function buildTimelineEntries(
  events: readonly GoEvent[],
  hotspots: readonly Hotspot[],
  now: Date,
  visitorZone: string,
  filterKind: GoEventKind | 'all' = 'all',
): TimelineEntry[] {
  const t = now.getTime();
  const horizon = t + HORIZON_MS;
  const waves = groupHotspotsByOffset(hotspots, now);
  const entries: TimelineEntry[] = [];

  for (const status of eventStatuses(events, now, visitorZone)) {
    const { event, startsAt, endsAt, state } = status;
    if (event.kind === 'raid-bosses') continue;
    if (filterKind !== 'all' && event.kind !== filterKind) continue;
    if (startsAt > horizon) continue;
    if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) continue;

    const global = !isLocalTime(event);
    const entryWaves: TimelineWave[] = [];

    for (const wave of waves) {
      // For a local-time event every wave runs the same wall clock; for a global
      // event every wave shares one instant. Either way the wave start is fixed.
      const waveStart = global ? startsAt : instantIn(event.start, wave.sampleTimeZone);
      const waveEnd = global ? endsAt : instantIn(event.end, wave.sampleTimeZone);
      if (!Number.isFinite(waveStart) || !Number.isFinite(waveEnd)) continue;

      let phase: WavePhase;
      let secondsUntil: number | undefined;
      if (t < waveStart) {
        phase = 'upcoming';
        secondsUntil = Math.round((waveStart - t) / 1000);
      } else if (t < waveEnd) {
        phase = 'live';
      } else {
        phase = 'ended';
      }

      entryWaves.push({
        offsetMinutes: zoneOffsetMinutes(waveStart, wave.sampleTimeZone),
        offsetLabel: getUtcOffsetLabel(new Date(waveStart), wave.sampleTimeZone),
        sampleTimeZone: wave.sampleTimeZone,
        cities: [...new Set(wave.hotspots.map((h) => h.city))],
        hotspots: wave.hotspots,
        startsAt: waveStart,
        endsAt: waveEnd,
        localStartLabel: clockIn(waveStart, wave.sampleTimeZone),
        localEndLabel: clockIn(waveEnd, wave.sampleTimeZone),
        phase,
        ...(secondsUntil === undefined ? {} : { secondsUntil }),
      });
    }

    let nextWave: TimelineEntry['nextWave'];
    // A global event activates in every wave at once, so there is no next wave.
    if (!global) {
      for (const wave of entryWaves) {
        if (wave.phase !== 'upcoming' || wave.secondsUntil === undefined) continue;
        if (!nextWave || wave.secondsUntil < nextWave.secondsUntil) {
          nextWave = { offsetLabel: wave.offsetLabel, cities: wave.cities, secondsUntil: wave.secondsUntil };
        }
      }
    }

    entries.push({
      event,
      kind: event.kind,
      isGlobal: global,
      startsAt,
      endsAt,
      startUtcLabel: utcClock(startsAt),
      endUtcLabel: utcClock(endsAt),
      startLabel: clockIn(startsAt, visitorZone),
      endLabel: clockIn(endsAt, visitorZone),
      phase: state.phase,
      waves: entryWaves,
      ...(nextWave === undefined ? {} : { nextWave }),
    });
  }

  return entries.sort((a, b) => a.startsAt - b.startsAt || a.event.id.localeCompare(b.event.id));
}

/**
 * Build the crisp 24-hour model for one hotspot's current local day.
 *
 * Bands are *estimates* fixed to local wall-clock hours; `scheduledEvents` are
 * the only real event data. Nothing here measures player activity.
 */
export function buildDayWindows(
  hotspot: Hotspot,
  now: Date,
  events: readonly GoEvent[] | null,
): DayWindowModel {
  const t = now.getTime();
  const clock = getLocalClock(now, hotspot.timeZone);
  const localYmd = clock.ymd;
  const dayStart = instantIn(`${localYmd}T00:00:00.000`, hotspot.timeZone);
  const dayEnd = instantIn(`${addDays(localYmd, 1)}T00:00:00.000`, hotspot.timeZone);

  const scheduledEvents: DayScheduledEvent[] = [];
  let nextScheduledEvent: DayWindowModel['nextScheduledEvent'] = null;

  for (const event of events ?? []) {
    // Boss rotations are multi-day reference data, not a day window.
    if (event.kind === 'raid-bosses') continue;

    const start = instantIn(event.start, hotspot.timeZone);
    const end = instantIn(event.end, hotspot.timeZone);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;

    // Overlaps the hotspot's local day (handles multi-day events and UTC feeds).
    if (start < dayEnd && end > dayStart) {
      const startsToday = start >= dayStart;
      const endsToday = end < dayEnd;
      const startMinute = startsToday ? minuteOffset(start, dayStart) : 0;
      const endMinute = endsToday ? minuteOffset(end, dayStart) : MINUTES_PER_DAY;

      scheduledEvents.push({
        id: event.id,
        kind: event.kind,
        name: event.name,
        startMinute,
        endMinute,
        startLabel: startsToday ? clockIn(start, hotspot.timeZone) : '00:00',
        endLabel: endsToday ? clockIn(end, hotspot.timeZone) : '24:00',
        isLive: start <= t && t < end,
        startsAtMs: start,
        endsAtMs: end,
      });
    }

    // Next (or currently live) event at this hotspot, by start instant.
    if (end > t && (nextScheduledEvent === null || start < nextScheduledEvent.startsAtMs)) {
      nextScheduledEvent = {
        name: event.name,
        kind: event.kind,
        startsAtMs: start,
        secondsUntil: Math.max(0, Math.round((start - t) / 1000)),
      };
    }
  }

  scheduledEvents.sort((a, b) => a.startsAtMs - b.startsAtMs || a.id.localeCompare(b.id));

  return {
    localYmd,
    currentMinute: Math.min(MINUTES_PER_DAY - 1, minuteOfDay(t, hotspot.timeZone)),
    offsetLabel: getUtcOffsetLabel(now, hotspot.timeZone),
    estimatedPeak: { ...ESTIMATED_PEAK },
    estimatedEvening: { ...ESTIMATED_EVENING },
    scheduledEvents,
    nextScheduledEvent,
    isModelOnly: true,
  };
}
