/**
 * PokeNow recommendation engine.
 *
 * Every hotspot is classified into exactly one tier based on its LOCAL time:
 *
 *   Tier 1  🔥 golden    18:00 ≤ t < 19:00   (Raid Hour = Wed, Spotlight Hour = Thu)
 *   Tier 2  🟢 peak      11:00 ≤ t < 20:00   (and not golden)
 *   Tier 3  ⏳ upcoming  everything else      (20:00 → 10:59)
 *
 * A scheduled event from the community feed (Raid Hour, Spotlight Hour, Raid Day,
 * Community Day) keeps the same tier names — `golden` — so existing components
 * keep working, but it is tagged separately (`eventKind`, `isScheduledEvent`,
 * `eventLabel`). A Raid Day can run 14:00–17:00 and still outrank a plain peak
 * estimate. Plain 18:00–19:00 Golden Time is marked as a local-time estimate, never
 * as a scheduled Raid Hour.
 *
 * Ranking (see `compareScored`):
 *   1. Lower tier number wins (golden > peak > upcoming).
 *   2. Inside `golden`, a scheduled Raid Hour / Raid Day beats a scheduled
 *      Spotlight Hour / Community Day, which beats a plain Golden Time estimate.
 *   3. upcoming: the spot that reaches its next window (11:00 or 18:00) soonest wins.
 *   4. Still tied (e.g. Seoul / Osaka / Tokyo share a clock): the spot closer to the
 *      player's last action, when one is set.
 *   5. `id` as a final deterministic tie-breaker (stable renders, stable tests).
 *   There is deliberately no "popularity" weight: we have no measured data for it,
 *   and PokeNow never claims live player counts (`reason.liveActivityAvailable`).
 *
 * Cooldown / soft-ban aware mode (TravelState ≠ free):
 *   For every spot we compute the distance from the player's last action and the
 *   remaining cooldown wait. The spot is then judged by the tier it will be in
 *   *when the player can safely act there* (`plan.arrivalTier`), not right now.
 *   A window that would have less than 15 minutes left on arrival is not counted.
 *   Inside a tier, shorter waits win (in 10-minute buckets, so near-equal waits
 *   fall through to the rules below). In free mode every wait is 0, so the
 *   ranking is exactly the rules above.
 *
 * Countdowns are resolved through `nextWallClockInstant`, so they stay exact to
 * the second across spring-forward (23 h) and fall-back (25 h) days.
 *
 * The engine is a pure function of (hotspots, instant, calendar) — no React, no
 * globals — so it is trivial to unit test and to reuse in a future API / bot.
 */

import type {
  DataBasis,
  EventCalendar,
  Hotspot,
  LocalClock,
  RecommendationEventKind,
  RecommendationReason,
  ScoredHotspot,
  ScheduledEventWindow,
  SpotStatus,
  Tier,
  TravelPlan,
  TravelState,
} from '../types';
import { getLocalClock, nextWallClockInstant } from './time';
import { activeScheduledWindow } from './schedule';
import { distanceKm } from './geo';
import { MAX_COOLDOWN_MINUTES, suggestedCooldownMinutes } from '../data/cooldowns';

const HOUR = 3600;
const DAY = 24 * HOUR;

/** Window boundaries in seconds-of-day. Ranges are half-open: [start, end). */
export const WINDOWS = {
  golden: { start: 18 * HOUR, end: 19 * HOUR },
  peak: { start: 11 * HOUR, end: 20 * HOUR },
} as const;

const TIER_RANK: Record<Tier, number> = { golden: 0, peak: 1, upcoming: 2 };

/** Seconds from `from` until the next occurrence of `target` (both seconds-of-day). 0 means "now". */
export function secondsUntil(target: number, from: number): number {
  return (((target - from) % DAY) + DAY) % DAY;
}

function inWindow(sod: number, w: { start: number; end: number }): boolean {
  return sod >= w.start && sod < w.end;
}

/** Tier for a given local clock. */
export function classify(clock: LocalClock): Tier {
  if (inWindow(clock.secondsOfDay, WINDOWS.golden)) return 'golden';
  if (inWindow(clock.secondsOfDay, WINDOWS.peak)) return 'peak';
  return 'upcoming';
}

const STATUS_BY_TIER: Record<Tier, SpotStatus> = {
  golden: 'raid-hour',
  peak: 'active',
  upcoming: 'quiet',
};

/**
 * Weekly in-game events that fall inside the golden window (local time).
 * Raid Hour: Wednesdays 18:00–19:00. Spotlight Hour: Thursdays 18:00–19:00 (moved from
 * Tuesday on 18 June 2026: https://pokemongo.com/news/choose-your-path-forever-forward-2026).
 * Event schedules are set by the game operator and can change — always check
 * official announcements for special weeks. The feed overrides this rule whenever
 * it loaded: a skipped Wednesday then means "Golden Time", not a Raid Hour.
 */
/** Day numbers (0 = Sunday) of the weekly 18:00–19:00 events. */
export const RAID_HOUR_WEEKDAY = 3;
export const SPOTLIGHT_WEEKDAY = 4;

/** Feed kinds that are worth travelling for and lift a spot to the `golden` tier. */
const ELEVATED_KINDS = new Set<RecommendationEventKind>(['raid-hour', 'spotlight', 'raid-day', 'community-day']);

/** Real seconds between `now` and an instant (rounded, never negative). */
const secondsBetween = (now: Date, at: number) => Math.max(0, Math.round((at - now.getTime()) / 1000));

const hourOf = (secondsOfDay: number) => Math.floor(secondsOfDay / HOUR);

/** Whether ranking labels came from the feed, a loaded feed without hourly events, or the weekly rule. */
function scheduleStatusFor(calendar?: EventCalendar): NonNullable<ScoredHotspot['scheduleStatus']> {
  if (!calendar || calendar.source === 'fallback') return 'fallback-weekly';
  const hasRankedEvents =
    calendar.raidHour.size > 0 ||
    calendar.spotlight.size > 0 ||
    (calendar.windows ?? []).some((w) => ELEVATED_KINDS.has(w.kind));
  return hasRankedEvents ? 'feed' : 'feed-empty';
}

/** Label for a scheduled window: the known weekly event names, otherwise the feed title. */
function labelForWindow(window: ScheduledEventWindow): string {
  if (window.kind === 'raid-hour') return 'Raid Hour';
  if (window.kind === 'spotlight') return 'Spotlight Hour';
  return window.name;
}

function reasonKindFor(kind: RecommendationEventKind): RecommendationReason['kind'] {
  if (kind === 'raid-hour') return 'raid-hour';
  if (kind === 'spotlight') return 'spotlight-hour';
  return 'special-event';
}

interface GoldenMatch {
  label: string;
  kind: RecommendationEventKind | null;
  scheduled: boolean;
  dataBasis: DataBasis;
}

/**
 * What a spot's 18:00–19:00 window actually is.
 * With a loaded feed, only a feed entry on that local date makes it scheduled:
 * the weekly rule never fills in a date the feed explicitly skipped.
 */
function goldenMatch(clock: LocalClock, calendar?: EventCalendar): GoldenMatch {
  if (calendar && calendar.source !== 'fallback') {
    if (calendar.raidHour.has(clock.ymd)) {
      return { label: 'Raid Hour', kind: 'raid-hour', scheduled: true, dataBasis: 'event-schedule' };
    }
    if (calendar.spotlight.has(clock.ymd)) {
      return { label: 'Spotlight Hour', kind: 'spotlight', scheduled: true, dataBasis: 'event-schedule' };
    }
    return { label: 'Golden Time', kind: null, scheduled: false, dataBasis: 'local-time-estimate' };
  }
  // Weekly fallback: the operator's regular cadence, not a feed-confirmed date.
  if (clock.weekday === RAID_HOUR_WEEKDAY) {
    return { label: 'Raid Hour', kind: 'raid-hour', scheduled: true, dataBasis: 'schedule-plus-estimate' };
  }
  if (clock.weekday === SPOTLIGHT_WEEKDAY) {
    return { label: 'Spotlight Hour', kind: 'spotlight', scheduled: true, dataBasis: 'schedule-plus-estimate' };
  }
  return { label: 'Golden Time', kind: null, scheduled: false, dataBasis: 'local-time-estimate' };
}

type LiveFields = Omit<ScoredHotspot, 'plan'>;

/** Live data for a hotspot at instant `at` (no travel considerations). */
function liveAt(hotspot: Hotspot, now: Date, calendar?: EventCalendar): LiveFields {
  const clock = getLocalClock(now, hotspot.timeZone);
  const sod = clock.secondsOfDay;
  const scheduleStatus = scheduleStatusFor(calendar);

  // A scheduled feed window running right now (18:00 Raid Hour, 14:00 Raid Day, …).
  const active = activeScheduledWindow(calendar, hotspot.timeZone, now, clock);
  const scheduled = active && ELEVATED_KINDS.has(active.window.kind as RecommendationEventKind) ? active : null;

  let tier: Tier;
  let eventLabel: string | null = null;
  let eventKind: RecommendationEventKind | null = null;
  let isScheduledEvent = false;
  let secondsUntilNextWindow = 0;
  let nextWindow: ScoredHotspot['nextWindow'] = null;
  let secondsLeftInWindow = 0;
  let reason: RecommendationReason;

  if (scheduled) {
    // Trust the feed's real window instead of the 18:00–19:00 estimate.
    tier = 'golden';
    eventKind = scheduled.window.kind as RecommendationEventKind;
    isScheduledEvent = true;
    eventLabel = labelForWindow(scheduled.window);
    secondsLeftInWindow = secondsBetween(now, scheduled.endsAt);
    reason = {
      kind: reasonKindFor(eventKind),
      eventName: scheduled.window.name,
      endsInSeconds: secondsLeftInWindow,
      dataBasis: 'event-schedule',
      liveActivityAvailable: false,
    };
  } else {
    tier = classify(clock);

    if (tier === 'golden') {
      const match = goldenMatch(clock, calendar);
      eventLabel = match.label;
      eventKind = match.kind;
      isScheduledEvent = match.scheduled;
      secondsLeftInWindow = secondsBetween(now, nextWallClockInstant(now, hotspot.timeZone, hourOf(WINDOWS.golden.end)));
      reason = {
        kind: !match.scheduled ? 'golden-estimate' : match.kind === 'raid-hour' ? 'raid-hour' : 'spotlight-hour',
        ...(match.scheduled ? { eventName: match.label } : {}),
        endsInSeconds: secondsLeftInWindow,
        dataBasis: match.dataBasis,
        liveActivityAvailable: false,
      };
    } else if (tier === 'peak') {
      secondsLeftInWindow = secondsBetween(now, nextWallClockInstant(now, hotspot.timeZone, hourOf(WINDOWS.peak.end)));
      if (sod < WINDOWS.golden.start) {
        secondsUntilNextWindow = secondsBetween(
          now,
          nextWallClockInstant(now, hotspot.timeZone, hourOf(WINDOWS.golden.start)),
        );
        nextWindow = 'golden';
      }
      reason = {
        kind: 'peak-estimate',
        endsInSeconds: secondsLeftInWindow,
        dataBasis: 'local-time-estimate',
        liveActivityAvailable: false,
      };
    } else {
      const peakAt = nextWallClockInstant(now, hotspot.timeZone, hourOf(WINDOWS.peak.start));
      const goldenAt = nextWallClockInstant(now, hotspot.timeZone, hourOf(WINDOWS.golden.start));
      if (peakAt <= goldenAt) {
        secondsUntilNextWindow = secondsBetween(now, peakAt);
        nextWindow = 'peak';
      } else {
        secondsUntilNextWindow = secondsBetween(now, goldenAt);
        nextWindow = 'golden';
      }
      reason = {
        kind: 'upcoming-estimate',
        startsInSeconds: secondsUntilNextWindow,
        dataBasis: 'local-time-estimate',
        liveActivityAvailable: false,
      };
    }
  }

  return {
    hotspot,
    clock,
    tier,
    status: STATUS_BY_TIER[tier],
    secondsUntilNextWindow,
    nextWindow,
    secondsLeftInWindow,
    eventLabel,
    eventKind,
    isScheduledEvent,
    scheduleStatus,
    reason,
  };
}

/** A window must stay open at least this long after arrival to be worth travelling for. */
export const MIN_USABLE_SECONDS = 15 * 60;
const WAIT_BUCKET_SECONDS = 10 * 60;

/** Remaining cooldown (seconds) before acting at `spot`, given the travel state. */
export function cooldownWait(
  spot: Pick<Hotspot, 'lat' | 'lng'>,
  travel: TravelState,
  now: Date,
): { distanceKm: number | null; waitSeconds: number } {
  if (travel.mode === 'free') return { distanceKm: null, waitSeconds: 0 };
  const km = distanceKm(travel.origin, spot);
  const elapsed = Math.max(0, (now.getTime() - travel.lastActionAt) / 1000);
  const need = suggestedCooldownMinutes(km) * 60;
  return { distanceKm: km, waitSeconds: Math.max(0, Math.ceil(need - elapsed)) };
}

/** Seconds until the whole cooldown (2h cap) has expired; 0 when free. */
export function secondsUntilFullyFree(travel: TravelState, now: Date): number {
  if (travel.mode === 'free') return 0;
  const elapsed = (now.getTime() - travel.lastActionAt) / 1000;
  return Math.max(0, Math.ceil(MAX_COOLDOWN_MINUTES * 60 - elapsed));
}

function planFor(
  hotspot: Hotspot,
  live: LiveFields,
  travel: TravelState,
  now: Date,
  calendar?: EventCalendar,
): TravelPlan {
  const { distanceKm: km, waitSeconds } = cooldownWait(hotspot, travel, now);
  const arriveAt = new Date(now.getTime() + waitSeconds * 1000);
  const atArrival = waitSeconds === 0 ? live : liveAt(hotspot, arriveAt, calendar);
  // When travelling, a window about to close is not worth the trip.
  const minUsable = waitSeconds === 0 ? 0 : MIN_USABLE_SECONDS;

  let arrivalTier = atArrival.tier;
  let untilWindow = atArrival.secondsUntilNextWindow;
  if (arrivalTier !== 'upcoming' && atArrival.secondsLeftInWindow < minUsable) {
    // golden ending soon → still inside peak (19:xx); peak ending soon → wait for tomorrow's 11:00.
    if (arrivalTier === 'golden') {
      arrivalTier = 'peak';
    } else {
      arrivalTier = 'upcoming';
      untilWindow = secondsBetween(arriveAt, nextWallClockInstant(arriveAt, hotspot.timeZone, hourOf(WINDOWS.peak.start)));
    }
  }

  return {
    distanceKm: km,
    waitSeconds,
    arrivalTier,
    arrivalEventLabel: arrivalTier === 'golden' ? atArrival.eventLabel : null,
    secondsUntilUsable: waitSeconds + (arrivalTier === 'upcoming' ? untilWindow : 0),
  };
}

/** Enrich a single hotspot with live data for `now`, plus a travel plan. */
export function scoreHotspot(
  hotspot: Hotspot,
  now: Date,
  travel: TravelState = { mode: 'free' },
  calendar?: EventCalendar,
): ScoredHotspot {
  const live = liveAt(hotspot, now, calendar);
  return { ...live, plan: planFor(hotspot, live, travel, now, calendar) };
}

/**
 * How much a golden spot's event is worth: Raid Hour / Raid Day are the windows
 * players travel for, Spotlight Hour / Community Day next, plain Golden Time last.
 */
function eventPriority(s: ScoredHotspot): number {
  if (!s.isScheduledEvent) return 0;
  if (s.eventKind === 'raid-hour' || s.eventKind === 'raid-day') return 2;
  if (s.eventKind === 'spotlight' || s.eventKind === 'community-day') return 1;
  return 0;
}

const waitBucket = (s: ScoredHotspot) => Math.ceil(s.plan.waitSeconds / WAIT_BUCKET_SECONDS);

/** Sort comparator implementing the ranking rules described at the top of the file. */
export function compareScored(a: ScoredHotspot, b: ScoredHotspot): number {
  const tierDiff = TIER_RANK[a.plan.arrivalTier] - TIER_RANK[b.plan.arrivalTier];
  if (tierDiff !== 0) return tierDiff;

  // A verified scheduled Raid Hour / Raid Day wins over a Spotlight Hour or estimate.
  const eventDiff = eventPriority(a) - eventPriority(b);
  if (eventDiff !== 0) return -eventDiff;

  if (a.plan.arrivalTier === 'upcoming') {
    const soonest = a.plan.secondsUntilUsable - b.plan.secondsUntilUsable;
    if (soonest !== 0) return soonest;
  } else {
    const waitDiff = waitBucket(a) - waitBucket(b);
    if (waitDiff !== 0) return waitDiff;
  }

  if (a.plan.distanceKm !== null && b.plan.distanceKm !== null) {
    const nearer = a.plan.distanceKm - b.plan.distanceKm;
    if (nearer !== 0) return nearer;
  }

  return a.hotspot.id.localeCompare(b.hotspot.id);
}

/** Why the higher-ranked spot beat the next one; mirrors the order in `compareScored`. */
function tieBreakerBetween(a: ScoredHotspot, b: ScoredHotspot): NonNullable<RecommendationReason['tieBreaker']> {
  if (TIER_RANK[a.plan.arrivalTier] !== TIER_RANK[b.plan.arrivalTier]) return 'tier';
  if (eventPriority(a) !== eventPriority(b)) return 'scheduled-event';
  if (a.plan.arrivalTier === 'upcoming') {
    if (a.plan.secondsUntilUsable !== b.plan.secondsUntilUsable) return 'soonest-window';
  } else if (waitBucket(a) !== waitBucket(b)) {
    return 'shorter-wait';
  }
  if (a.plan.distanceKm !== null && b.plan.distanceKm !== null && a.plan.distanceKm !== b.plan.distanceKm) {
    return 'closer-distance';
  }
  return 'alphabetical-id';
}

/** Score and rank all hotspots. The first element is the "Best Raid Spot Now". */
export function rankHotspots(
  hotspots: readonly Hotspot[],
  now: Date,
  travel: TravelState = { mode: 'free' },
  calendar?: EventCalendar,
): ScoredHotspot[] {
  const ranked = hotspots.map((h) => scoreHotspot(h, now, travel, calendar)).sort(compareScored);
  // Explain each adjacent pair, so the UI can say why #1 is ahead of #2.
  for (let i = 0; i < ranked.length - 1; i++) {
    const reason = ranked[i].reason;
    if (reason) reason.tieBreaker = tieBreakerBetween(ranked[i], ranked[i + 1]);
  }
  return ranked;
}
