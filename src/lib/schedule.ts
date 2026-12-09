/**
 * Pokémon GO event feed: parsing and local-time maths. Pure, no React.
 *
 * Source: ScrapedDuck (https://github.com/bigfoott/ScrapedDuck), an open-source
 * JSON mirror of the community calendar at Leek Duck. It is unofficial; the UI
 * says so and links to Leek Duck.
 *
 * Times in the feed come in two forms:
 *  - "2026-11-21T14:00:00.000"  local wall-clock time — the event runs at that
 *    time in every time zone (Community Day, Raid Hour, …);
 *  - "2026-11-21T14:00:00.000Z" one global instant.
 * A local-time event starts first at UTC+14 and ends last at UTC−12. For one
 * visitor we report it in their own zone, and whether it still runs elsewhere.
 */

import type { EventCalendar, LocalClock, ScheduledEventWindow } from '../types';
import { getLocalClock, wallClockToInstant, zoneOffsetMinutes } from './time';

// Re-exported for callers that used the schedule-local helper before it moved to lib/time.ts.
export { zoneOffsetMinutes };

export const FEED_URL = 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.min.json';
export const FEED_SOURCE_URL = 'https://leekduck.com/events/';

/** Feed event types we show, mapped to our own kinds. Everything else is ignored. */
const KIND_BY_TYPE = {
  'raid-hour': 'raid-hour',
  'pokemon-spotlight-hour': 'spotlight',
  'community-day': 'community-day',
  'raid-day': 'raid-day',
  'raid-weekend': 'raid-day',
  'raid-battles': 'raid-bosses',
  'elite-raids': 'raid-bosses',
  event: 'event',
  'live-event': 'event',
  'wild-area': 'event',
  'pokemon-go-fest': 'event',
  'pokemon-go-tour': 'event',
  'safari-zone': 'event',
  'city-safari': 'event',
} as const;

export type GoEventKind = (typeof KIND_BY_TYPE)[keyof typeof KIND_BY_TYPE];

export interface GoEvent {
  id: string;
  kind: GoEventKind;
  name: string;
  /** Feed time strings, as given (local wall time, or UTC with a trailing Z). */
  start: string;
  end: string;
  /** Leek Duck page for the event. */
  link: string;
  /** Raid bosses (raid-bosses kind) or featured Pokémon (spotlight / community day). Names only. */
  pokemon: string[];
  /** Spotlight bonus text, e.g. "2× Catch Candy". */
  bonus?: string;
}

interface RawEvent {
  eventID?: unknown;
  name?: unknown;
  eventType?: unknown;
  link?: unknown;
  start?: unknown;
  end?: unknown;
  extraData?: {
    raidbattles?: { bosses?: { name?: unknown }[] };
    spotlight?: { name?: unknown; bonus?: unknown };
    communityday?: { spawns?: { name?: unknown }[] };
  } | null;
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z?$/;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const names = (list: { name?: unknown }[] | undefined): string[] =>
  (list ?? []).map((p) => str(p.name)).filter(Boolean);

/**
 * Turns the raw feed into our events. Defensive: unknown types, missing dates
 * and malformed entries are dropped instead of throwing, so a feed change can't
 * break the page. Only names are kept — never the artwork URLs in the feed.
 */
export function parseFeed(raw: unknown): GoEvent[] {
  if (!Array.isArray(raw)) return [];
  const out: GoEvent[] = [];
  const seen = new Set<string>();
  for (const item of raw as RawEvent[]) {
    if (!item || typeof item !== 'object') continue;
    const type = str(item.eventType) as keyof typeof KIND_BY_TYPE;
    const kind = KIND_BY_TYPE[type];
    const id = str(item.eventID);
    const start = str(item.start);
    const end = str(item.end);
    if (!kind || !id || seen.has(id) || !ISO.test(start) || !ISO.test(end)) continue;
    const link = str(item.link);
    const x = item.extraData ?? {};
    const pokemon =
      kind === 'raid-bosses'
        ? names(x.raidbattles?.bosses)
        : kind === 'community-day'
          ? names(x.communityday?.spawns)
          : [];
    seen.add(id);
    out.push({
      id,
      kind,
      name: str(item.name) || id,
      start,
      end,
      link: link.startsWith('https://') ? link : FEED_SOURCE_URL,
      pokemon,
      bonus: kind === 'spotlight' ? str(x.spotlight?.bonus) || undefined : undefined,
    });
  }
  return out;
}

/** Latest civil time-zone offset in use (minutes east of UTC): UTC−12. */
const LATEST_OFFSET = -12 * 60;
const MINUTE = 60_000;

const isUtc = (s: string) => s.endsWith('Z');

/** Feed wall-clock string read as if it were UTC (for local-time events). */
function wallMs(s: string): number {
  return Date.parse(isUtc(s) ? s : `${s.replace(/\.\d+$/, '')}Z`);
}

/** The instant a feed time happens in `timeZone` (DST-aware); global times are returned as-is. */
export function instantIn(s: string, timeZone: string): number {
  return isUtc(s) ? Date.parse(s) : wallClockToInstant(wallMs(s), timeZone);
}

export type EventState =
  /** Not started in the visitor's zone yet. */
  | { phase: 'upcoming'; secondsUntil: number }
  /** Running now in the visitor's zone. */
  | { phase: 'live'; secondsLeft: number }
  /** Over in the visitor's zone, still running in zones further west. */
  | { phase: 'elsewhere' };

export interface EventStatus {
  event: GoEvent;
  state: EventState;
  /** Start / end in the visitor's zone (epoch ms). */
  startsAt: number;
  endsAt: number;
}

/** State of every event that hasn't finished everywhere yet, by start time. */
export function eventStatuses(events: readonly GoEvent[], now: Date, timeZone: string): EventStatus[] {
  const t = now.getTime();
  const out: EventStatus[] = [];
  for (const event of events) {
    const endsEverywhere = isUtc(event.end) ? Date.parse(event.end) : wallMs(event.end) - LATEST_OFFSET * MINUTE;
    if (endsEverywhere <= t) continue;
    const startsAt = instantIn(event.start, timeZone);
    const endsAt = instantIn(event.end, timeZone);
    const state: EventState =
      t < startsAt
        ? { phase: 'upcoming', secondsUntil: Math.round((startsAt - t) / 1000) }
        : t < endsAt
          ? { phase: 'live', secondsLeft: Math.round((endsAt - t) / 1000) }
          : { phase: 'elsewhere' };
    out.push({ event, state, startsAt, endsAt });
  }
  return out.sort((a, b) => a.startsAt - b.startsAt || a.event.id.localeCompare(b.event.id));
}

/** Local wall-clock "HH:MM" of a feed time (as announced for local-time events). */
export function wallClock(s: string): string {
  return s.slice(11, 16);
}

/** "YYYY-MM-DD" part of a feed time. */
export function wallDate(s: string): string {
  return s.slice(0, 10);
}

export const isLocalTime = (e: GoEvent) => !isUtc(e.start);

/**
 * Local dates of the 18:00 Raid Hours / Spotlight Hours in the feed, for the
 * ranking labels, plus the full start/end windows of every event we rank on.
 *
 * Returns null only when the feed has no events at all (nothing is known about
 * any date). A non-empty feed always yields `source: 'feed'`, even when no date
 * has an 18:00 event: that is a confirmed "no scheduled hourly event", which the
 * ranking must never replace with the weekly Wednesday/Thursday rule.
 */
export function calendarFrom(events: readonly GoEvent[]): EventCalendar | null {
  if (events.length === 0) return null;

  const raidHour = new Set<string>();
  const spotlight = new Set<string>();
  const windows: ScheduledEventWindow[] = [];

  for (const e of events) {
    const local = isLocalTime(e);
    if (local && wallClock(e.start) === '18:00') {
      if (e.kind === 'raid-hour') raidHour.add(wallDate(e.start));
      else if (e.kind === 'spotlight') spotlight.add(wallDate(e.start));
    }
    // Raid bosses are a roster, not a play window; every other kind is a window.
    if (e.kind !== 'raid-bosses') {
      windows.push({
        id: e.id,
        kind: e.kind,
        name: e.name,
        start: e.start,
        end: e.end,
        link: e.link,
      });
    }
  }

  windows.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
  return { raidHour, spotlight, windows, source: 'feed' };
}

/** A feed window resolved to instants in one place's time zone. */
export interface ActiveEventWindow {
  window: ScheduledEventWindow;
  startsAt: number;
  endsAt: number;
}

/** When several windows overlap, the more specific event wins. */
const WINDOW_PRIORITY: Record<ScheduledEventWindow['kind'], number> = {
  'raid-hour': 0,
  'raid-day': 1,
  'community-day': 2,
  spotlight: 3,
  event: 4,
};

/**
 * The scheduled feed window running right now at a place, if any. `clock` may be
 * passed when the caller already has it (the ranking runs every second).
 */
export function activeScheduledWindow(
  calendar: EventCalendar | undefined,
  timeZone: string,
  now: Date,
  clock?: LocalClock,
): ActiveEventWindow | null {
  const windows = calendar?.windows;
  if (!windows || windows.length === 0) return null;

  const local = clock ?? getLocalClock(now, timeZone);
  const t = now.getTime();
  let best: ActiveEventWindow | null = null;

  for (const window of windows) {
    // Cheap date filter first: local wall-clock events can only run on the
    // dates they announce, so we skip the offset maths for most windows.
    if (!isUtc(window.start) && (local.ymd < wallDate(window.start) || local.ymd > wallDate(window.end))) continue;
    const startsAt = instantIn(window.start, timeZone);
    const endsAt = instantIn(window.end, timeZone);
    if (t < startsAt || t >= endsAt) continue;
    if (
      !best ||
      WINDOW_PRIORITY[window.kind] < WINDOW_PRIORITY[best.window.kind] ||
      (WINDOW_PRIORITY[window.kind] === WINDOW_PRIORITY[best.window.kind] && startsAt < best.startsAt)
    ) {
      best = { window, startsAt, endsAt };
    }
  }

  return best;
}

/** Next (or current) feed event of `kind` at a place in `timeZone`: live with time left, or time until it starts. */
export function nextEventAt(
  events: readonly GoEvent[],
  kind: GoEventKind,
  timeZone: string,
  now: Date,
): { live: true; secondsLeft: number } | { live: false; secondsUntil: number } | null {
  const t = now.getTime();
  let best: { start: number; end: number } | null = null;
  for (const e of events) {
    if (e.kind !== kind) continue;
    const start = instantIn(e.start, timeZone);
    const end = instantIn(e.end, timeZone);
    if (end <= t) continue;
    if (!best || start < best.start) best = { start, end };
  }
  if (!best) return null;
  return best.start <= t
    ? { live: true, secondsLeft: Math.round((best.end - t) / 1000) }
    : { live: false, secondsUntil: Math.round((best.start - t) / 1000) };
}
