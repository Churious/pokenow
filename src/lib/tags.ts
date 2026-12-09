/**
 * Live "spot tag" helpers: anonymous busy / weather / event check-ins.
 *
 * Counts come only from the report Worker (worker/report-worker.js); nothing is
 * seeded or invented here. A single report is never presented as crowd consensus
 * — see MIN_REPORT_SAMPLES and hasMinimumSample().
 */

export type SpotTagKind = 'busy' | 'weather' | 'event';

export interface SpotTagEntry {
  count: number;
  updatedAt: number;
}

export type SpotTagsMap = Record<string, Partial<Record<SpotTagKind, SpotTagEntry>>>;

/** Report outcome. 'error' / 'disabled' are surfaced by SpotTagBar. */
export type SpotVoteOutcome = 'voted' | 'cooldown' | 'error' | 'disabled';

/** Callback type used by BestSpot / SpotRow props (kept stable). */
export type SpotVoteFn = (spotId: string, tag: SpotTagKind) => Promise<'voted' | 'cooldown'>;

/** Every kind in display order. */
export const SPOT_TAG_KINDS: readonly SpotTagKind[] = ['busy', 'weather', 'event'];

/** Reports older than this are expired (the Worker's TAG_TTL_SECONDS is 3600). */
export const TAG_TTL_MS = 60 * 60 * 1000;
/** 30–60 minutes old: still shown, but labeled "older". */
export const STALE_TAG_MS = 30 * 60 * 1000;
/** Below this many reports a tag is labeled unverified (matches the Worker's MIN_TAG_SAMPLE_SIZE). */
export const MIN_REPORT_SAMPLES = 3;
export const VOTE_COOLDOWN_MS = 15 * 60 * 1000;

export type TagFreshness = 'fresh' | 'aging' | 'expired' | 'none';

export function tagsEndpointFrom(reportUrl: string): string {
  if (!reportUrl) return '';
  return reportUrl.replace(/\/report\/?$/, '/tags');
}

function voteKey(spotId: string, tag: SpotTagKind): string {
  return `pokenow:tag-vote:${spotId}:${tag}`;
}

export function canVoteLocally(spotId: string, tag: SpotTagKind, now = Date.now()): boolean {
  try {
    const raw = window.localStorage.getItem(voteKey(spotId, tag));
    if (!raw) return true;
    const ts = Number(raw);
    return !Number.isFinite(ts) || now - ts >= VOTE_COOLDOWN_MS;
  } catch {
    return true;
  }
}

export function markVotedLocally(spotId: string, tag: SpotTagKind, now = Date.now()): void {
  try {
    window.localStorage.setItem(voteKey(spotId, tag), String(now));
  } catch {
    // ignore storage quota/privacy mode errors
  }
}

function hasCount(entry: SpotTagEntry | undefined): entry is SpotTagEntry {
  return !!entry && Number.isFinite(entry.count) && entry.count > 0 && Number.isFinite(entry.updatedAt);
}

/**
 * How trustworthy the timestamp is: 'fresh' (<30 min), 'aging' (30–60 min,
 * shown as "Older · Nm ago"), 'expired' (>=60 min) or 'none' (no reports).
 */
export function tagFreshness(entry: SpotTagEntry | undefined, now = Date.now()): TagFreshness {
  if (!hasCount(entry)) return 'none';
  const age = now - entry.updatedAt;
  if (age >= TAG_TTL_MS) return 'expired';
  if (age >= STALE_TAG_MS) return 'aging';
  return 'fresh';
}

/** True once a tag has enough reports to be worth showing without the "unverified" cue. */
export function hasMinimumSample(entry: SpotTagEntry | undefined, minSamples = MIN_REPORT_SAMPLES): boolean {
  return hasCount(entry) && entry.count >= minSamples;
}

/**
 * Drops expired entries and empty spots. Never adds data, and does not mutate
 * the input map (the Worker prunes too; this keeps a long-open tab honest).
 */
export function pruneSpotTags(tags: SpotTagsMap, now = Date.now()): SpotTagsMap {
  const out: SpotTagsMap = {};
  for (const [spotId, entries] of Object.entries(tags ?? {})) {
    if (!entries || typeof entries !== 'object') continue;
    const kept: Partial<Record<SpotTagKind, SpotTagEntry>> = {};
    for (const kind of SPOT_TAG_KINDS) {
      const entry = entries[kind];
      if (tagFreshness(entry, now) === 'expired' || !hasCount(entry)) continue;
      kept[kind] = { count: entry.count, updatedAt: entry.updatedAt };
    }
    if (Object.keys(kept).length > 0) out[spotId] = kept;
  }
  return out;
}

/** Newest report timestamp across the given kinds, or null when there is none. */
export function latestTagTimestamp(entries?: Partial<Record<SpotTagKind, SpotTagEntry>>): number | null {
  if (!entries) return null;
  let latest: number | null = null;
  for (const kind of SPOT_TAG_KINDS) {
    const entry = entries[kind];
    if (!hasCount(entry)) continue;
    if (latest === null || entry.updatedAt > latest) latest = entry.updatedAt;
  }
  return latest;
}

/**
 * Local increment helper for an optimistic preview. The hook no longer uses it:
 * counts are only replaced by the Worker's response, so a rejected report never
 * appears as activity. Kept for callers that want a purely local estimate.
 */
export function applyOptimisticTag(
  tags: SpotTagsMap,
  spotId: string,
  tag: SpotTagKind,
  now = Date.now(),
): SpotTagsMap {
  const current = tags[spotId] ?? {};
  const prev = current[tag];
  const activeCount = prev && now - prev.updatedAt < TAG_TTL_MS ? prev.count : 0;
  return {
    ...tags,
    [spotId]: {
      ...current,
      [tag]: { count: activeCount + 1, updatedAt: now },
    },
  };
}
