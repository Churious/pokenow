/**
 * Shared domain types for PokeNow.
 * Keep these framework-agnostic so they can be reused by tests, scripts or a future API.
 */

/** Broad region used for grouping / filtering in the UI. */
export type Region = 'Asia-Pacific' | 'Europe & Middle East' | 'Americas';

/** A community-curated Pokémon GO hotspot. One entry = one copyable coordinate. */
export interface Hotspot {
  /** Stable, URL-safe unique id (kebab-case). Never change once published. */
  id: string;
  /** City name shown as the card title, e.g. "Tokyo". */
  city: string;
  /** The specific spot inside the city, e.g. "Shinjuku Station". */
  spot: string;
  /** ISO 3166-1 alpha-2 country code, e.g. "JP". */
  countryCode: string;
  region: Region;
  /** WGS84 latitude in decimal degrees (-90..90). Use 4–6 decimals. */
  lat: number;
  /** WGS84 longitude in decimal degrees (-180..180). Use 4–6 decimals. */
  lng: number;
  /**
   * IANA time zone identifier, e.g. "Asia/Tokyo".
   * DST is resolved automatically by Intl.DateTimeFormat — never hard-code UTC offsets.
   */
  timeZone: string;
  /** Optional one-line factual note shown on the spot page (what is there, not how good it is). */
  note?: string;
}

/** Recommendation tiers, highest priority first. */
export type Tier = 'golden' | 'peak' | 'upcoming';

/** Status badge displayed on every card. */
export type SpotStatus = 'raid-hour' | 'active' | 'quiet';

/** A wall-clock snapshot of a time zone at a given instant. */
export interface LocalClock {
  hour: number; // 0–23
  minute: number; // 0–59
  second: number; // 0–59
  /** 0 = Sunday … 6 = Saturday (local to the hotspot). */
  weekday: number;
  /** Seconds elapsed since local midnight (0–86399). */
  secondsOfDay: number;
  /** Local calendar date, "YYYY-MM-DD". */
  ymd: string;
}

/**
 * Local dates ("YYYY-MM-DD") and optional full time windows for scheduled events
 * taken from the event feed. When `source === 'feed'`, an empty set means the feed
 * loaded and confirmed no 18:00 event on that date (distinct from feed failure).
 */
export interface ScheduledEventWindow {
  id: string;
  kind: 'raid-hour' | 'spotlight' | 'community-day' | 'raid-day' | 'event';
  name: string;
  /** Feed ISO start string (local wall-clock without Z, or UTC with Z). */
  start: string;
  /** Feed ISO end string (local wall-clock without Z, or UTC with Z). */
  end: string;
  link: string;
}

export interface EventCalendar {
  raidHour: ReadonlySet<string>;
  spotlight: ReadonlySet<string>;
  /** Full event windows from the feed, including non-18:00 Raid Days / Community Days / custom Raid Hours. */
  windows?: readonly ScheduledEventWindow[];
  /** Distinguishes a loaded feed (even if empty for today) from weekly-rule fallback. */
  source?: 'feed' | 'fallback';
}

export type RecommendationEventKind = 'raid-hour' | 'spotlight' | 'community-day' | 'raid-day' | 'event';

export type RecommendationReasonKind =
  | 'raid-hour'
  | 'spotlight-hour'
  | 'special-event'
  | 'golden-estimate'
  | 'peak-estimate'
  | 'upcoming-estimate';

export type DataBasis = 'event-schedule' | 'local-time-estimate' | 'schedule-plus-estimate';

export type TieBreakerReason =
  | 'scheduled-event'
  | 'tier'
  | 'soonest-window'
  | 'shorter-wait'
  | 'closer-distance'
  | 'alphabetical-id';

/** Human-explainable basis for why a hotspot received its status and rank. */
export interface RecommendationReason {
  kind: RecommendationReasonKind;
  /** Official/community event title when an event schedule match applies. */
  eventName?: string;
  /** Seconds until this event or window starts (when upcoming). */
  startsInSeconds?: number;
  /** Seconds remaining in the active event or estimated window. */
  endsInSeconds?: number;
  /** Whether this recommendation comes from event schedule data, local-time estimate, or both. */
  dataBasis: DataBasis;
  /** Explicit statement that PokeNow does not measure live player counts. */
  liveActivityAvailable: false;
  /** Explains how a tie against an adjacent spot was broken (set by rankHotspots when applicable). */
  tieBreaker?: TieBreakerReason;
}

/** A hotspot enriched with live, computed data. */
export interface ScoredHotspot {
  hotspot: Hotspot;
  clock: LocalClock;
  tier: Tier;
  status: SpotStatus;
  /** Seconds until the next window start (11:00 or 18:00 local, or scheduled event); 0 if a window is open now. */
  secondsUntilNextWindow: number;
  /** Which window comes next, for countdown labels. */
  nextWindow: 'peak' | 'golden' | null;
  /** Seconds left in the currently open window (golden or peak); 0 if none. */
  secondsLeftInWindow: number;
  /** Human label for active event or local-time golden window, if any. */
  eventLabel: string | null;
  /** Specific scheduled event kind active right now, or null if this is only a local-time estimate. */
  eventKind?: RecommendationEventKind | null;
  /** True only when backed by a scheduled event (feed or weekly Raid/Spotlight rule), never general Golden Time. */
  isScheduledEvent?: boolean;
  /** Whether event classification came from the live feed, an empty loaded feed, or weekly fallback. */
  scheduleStatus?: 'feed' | 'feed-empty' | 'fallback-weekly';
  /** Structured explanation shown in the UI to separate schedule facts from local-time estimates. */
  reason?: RecommendationReason;
  /** Travel plan from the player's last action location (see TravelState). */
  plan: TravelPlan;
}

/** Verified external reference for editorial and methodology transparency. */
export interface SourceReference {
  label: string;
  url: string;
  kind: 'official' | 'transit' | 'civic' | 'community' | 'reference';
}

/** Common data-transparency metadata rendered across schedule, ranking, cooldown, and report views. */
export interface DataTransparency {
  id: 'ranking' | 'events' | 'cooldown' | 'community-reports';
  source: string;
  sourceUrl: string;
  status: 'live' | 'cached' | 'stale' | 'fallback' | 'unavailable';
  lastFetchedAt?: number;
  lastVerified?: string;
  methodology: string;
  limitations: string;
  /** Structured metadata used by the UI to render localized transparency copy. */
  meta?: {
    scheduleStatus?: 'feed' | 'feed-empty' | 'fallback-weekly';
    eventCount?: number;
    refreshFailed?: boolean;
    errorMessage?: string;
    workerEnabled?: boolean;
  };
}

/** Verifiable per-hotspot editorial content (no invented gym counts or unverified visit anecdotes). */
export interface HotspotEditorialContent {
  hotspotId: string;
  overview: string;
  selectionReason?: string;
  accessNotes?: readonly string[];
  transitNotes?: readonly string[];
  localPlayNotes?: readonly string[];
  eventNotes?: readonly string[];
  communityNotes?: readonly string[];
  nearbyComparison?: string;
  limitationsNote?: string;
  sources: readonly SourceReference[];
  /** ISO date ("YYYY-MM-DD") when the editorial facts and public links were last checked. */
  lastVerified?: string;
  /**
   * False when verifiable public documentation is still limited; the page stays fully
   * accessible to visitors but is marked `noindex, follow` and omitted from sitemap.xml.
   */
  indexable: boolean;
}

/** Original practical guide article for /guides and /guides/<slug>. */
export interface GuideArticle {
  slug: string;
  title: string;
  summary: string;
  readingMinutes: number;
  lastVerified: string;
  sections: readonly {
    heading: string;
    paragraphs: readonly string[];
    bullets?: readonly string[];
  }[];
  sources: readonly SourceReference[];
}

/** Resolved page route for both static HTML generation and client-side rendering. */
export type PageRoute =
  | { kind: 'home' }
  | { kind: 'spot'; spot: Hotspot }
  | { kind: 'hotspots' }
  | { kind: 'events' }
  | { kind: 'timeline' }
  | { kind: 'communities' }
  | { kind: 'guides'; slug?: string }
  | { kind: 'methodology' }
  | { kind: 'about' }
  | { kind: 'contact' }
  | { kind: 'not-found'; pathname: string };

/**
 * The player's cooldown situation.
 *  - free:     no cooldown-triggering action in the last 2 hours → can go anywhere.
 *  - cooldown: acted recently at `origin`; must wait before acting far away.
 *  - softban:  same math as cooldown (wait out the timer measured from the last
 *              successful action), but the UI shows recovery guidance.
 */
export type TravelState =
  | { mode: 'free' }
  | {
      mode: 'cooldown' | 'softban';
      /** Where the last cooldown-triggering action happened. */
      origin: { lat: number; lng: number; label: string };
      /** Epoch ms of that action. */
      lastActionAt: number;
    };

export interface TravelPlan {
  /** Great-circle distance from the last action location; null in free mode. */
  distanceKm: number | null;
  /** Seconds the player still has to wait before acting at this spot (0 = go now). */
  waitSeconds: number;
  /** Tier the spot will be in when the player can safely act there. */
  arrivalTier: Tier;
  /** Weekly event label at arrival (Raid Hour / Spotlight Hour / Golden Time). */
  arrivalEventLabel: string | null;
  /** Seconds from now until a usable raid window is open at this spot, wait included. */
  secondsUntilUsable: number;
}
