/**
 * Data-transparency metadata shown next to rankings, the event schedule, the
 * cooldown table and community reports.
 *
 * Pure builders only: callers pass the current state (feed status, feature flags)
 * and get a `DataTransparency` record describing source, freshness, method and
 * known limits. Nothing here claims live player telemetry or official approval —
 * PokeNow measures no player activity, and the game operator publishes no
 * cooldown table.
 */

import type { DataTransparency, ScoredHotspot } from '../types';
import { FEED_SOURCE_URL, FEED_URL } from './schedule';

/** Public repository, so every limitation below can be checked in the source. */
export const REPO_URL = 'https://github.com/Churious/pokenow';
const OFFICIAL_NEWS_URL = 'https://pokemongo.com/news';

/** Structural copy of the hook's `FeedState` (lib stays free of React imports). */
export type FeedTransparencyInput =
  | { status: 'loading' }
  | { status: 'ready'; events: readonly unknown[]; fetchedAt: number; stale: boolean; refreshFailed?: boolean }
  | { status: 'error'; errorMessage?: string };

const METHODOLOGY_RANKING =
  'Each hotspot is classified by its own IANA time zone: 11:00–20:00 local is the peak window and ' +
  '18:00–19:00 is Golden Time. When the community feed confirms a Raid Hour, Spotlight Hour, Raid Day or ' +
  'Community Day for a local date, that real start/end window replaces the estimate. Ties are broken by ' +
  'arrival tier, scheduled-event relevance, shorter cooldown wait, distance from the last action and finally ' +
  'the stable hotspot id.';

const LIMITATIONS_RANKING =
  'PokeNow does not measure live player counts or server activity, so every recommendation is a planning ' +
  'estimate from clock times and the community schedule. A feed-confirmed event is a schedule fact, not proof ' +
  'that players are there now. Game events can be changed or cancelled by the operator.';

/**
 * Ranking transparency. `feed` means the feed loaded with at least one hourly
 * event, `feed-empty` means it loaded but listed none (estimates everywhere), and
 * `fallback-weekly` means no feed data, so the Wednesday/Thursday rule applies.
 */
export function rankingTransparency(
  scheduleStatus: NonNullable<ScoredHotspot['scheduleStatus']> = 'fallback-weekly',
): DataTransparency {
  const feedBacked = scheduleStatus === 'feed';
  return {
    id: 'ranking',
    source: feedBacked
      ? 'PokeNow ranking engine (IANA local time zones + community event feed)'
      : 'PokeNow ranking engine (IANA local time zones + weekly event rule)',
    sourceUrl: REPO_URL,
    status: feedBacked ? 'live' : 'fallback',
    methodology: METHODOLOGY_RANKING,
    limitations:
      (scheduleStatus === 'feed-empty'
        ? 'The event feed loaded but lists no Raid Hour or Spotlight Hour for the coming days, so all Golden Time ' +
          'labels are local-time estimates. '
        : scheduleStatus === 'fallback-weekly'
          ? 'The event feed is unavailable, so Raid Hour and Spotlight Hour follow the regular weekly rule and may ' +
            'be wrong for weeks with a skipped or moved event. '
          : '') + LIMITATIONS_RANKING,
    meta: { scheduleStatus },
  };
}

/** Freshness and failure state of the community event feed. */
export function eventsTransparency(feed: FeedTransparencyInput): DataTransparency {
  const base = {
    id: 'events' as const,
    source: 'ScrapedDuck community event feed (unofficial mirror of the Leek Duck calendar)',
    sourceUrl: FEED_SOURCE_URL,
    methodology:
      'Times are read from the community feed at ' +
      FEED_URL +
      '. Local wall-clock times (no Z) run at that time in every time zone in turn; UTC times (with Z) are one ' +
      'global instant. Countdowns use each zone’s real UTC offset, including DST changes.',
    limitations:
      'Unofficial community data, not an official API. Event names and times can change after publication; ' +
      'local-time events start first in the east and end last in the west. The feed is cached for 30 minutes and ' +
      'may be stale or unavailable.',
  };

  if (feed.status === 'loading') {
    return { ...base, status: 'unavailable' };
  }

  if (feed.status === 'error') {
    return {
      ...base,
      status: 'unavailable',
      methodology:
        base.methodology +
        (feed.errorMessage ? ` The latest refresh failed (${feed.errorMessage}).` : ' The latest refresh failed.'),
      meta: { refreshFailed: true, errorMessage: feed.errorMessage },
    };
  }

  const stale = feed.stale;
  return {
    ...base,
    status: stale ? 'stale' : 'live',
    lastFetchedAt: feed.fetchedAt,
    methodology:
      base.methodology +
      ` The last successful load returned ${feed.events.length} event${feed.events.length === 1 ? '' : 's'}.` +
      (stale
        ? feed.refreshFailed
          ? ' A cached copy is shown because the latest refresh failed.'
          : ' A cached copy is shown while a refresh is pending.'
        : ''),
    meta: { eventCount: feed.events.length, refreshFailed: Boolean(feed.refreshFailed) },
  };
}

/** Unofficial cooldown table used by the travel planner. */
export function cooldownTransparency(): DataTransparency {
  return {
    id: 'cooldown',
    source: 'Unofficial community-compiled distance cooldown table',
    sourceUrl: `${REPO_URL}/blob/main/src/data/cooldowns.ts`,
    status: 'fallback',
    methodology:
      'Wait times come from a widely circulated community chart, rounded into 10-minute bands with a two-hour ' +
      'cap. The planner adds the wait to the clock time and re-scores the hotspot at arrival.',
    limitations:
      'The game operator has never published a cooldown table and does not endorse these numbers. Community ' +
      'sources disagree by several minutes in the mid-range. Treat them as conservative planning hints, never as ' +
      'a guarantee about account safety or real-world travel time.',
  };
}

/** Visitor reports: the in-site Worker form, or the GitHub issue forms as fallback. */
export function communityReportsTransparency(enabled: boolean): DataTransparency {
  return {
    id: 'community-reports',
    source: enabled
      ? 'PokeNow report form (Cloudflare Worker opens a GitHub issue)'
      : 'GitHub issue forms (no in-site report form configured)',
    sourceUrl: enabled ? `${REPO_URL}/issues` : `${REPO_URL}/issues/new/choose`,
    status: enabled ? 'live' : 'fallback',
    methodology: enabled
      ? 'Visitor submissions are rate-limited, checked with a Turnstile challenge, fenced as plain text and opened ' +
        'as a GitHub issue for a maintainer to review.'
      : 'Visitors submit corrections through the repository issue forms; a maintainer reviews every issue before ' +
        'anything is changed.',
    limitations:
      'Reports and community listings are reviewed, not automatically verified, and may be incomplete or out of ' +
      'date. Community links are not operated by PokeNow. Official announcements at ' +
      OFFICIAL_NEWS_URL +
      ' always take precedence over this site.',
    meta: { workerEnabled: enabled },
  };
}
