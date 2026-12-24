/**
 * Runtime configuration, read from Vite env vars (see `.env.example`).
 * Everything is optional so the app runs out of the box with `npm run dev`.
 */

const env = import.meta.env;

/** Where an ad unit may appear. Slot ids and placement opt-ins are separate on purpose. */
export type AdPlacement = 'top' | 'anchor' | 'inFeed' | 'sidebar';

export interface AdPlacements {
  top: boolean;
  anchor: boolean;
  inFeed: boolean;
  sidebar: boolean;
}

/** The shape `hasActiveAdSlots` needs; `docs/OPERATING.md` documents the env vars behind it. */
export interface AdsenseConfig {
  client: string;
  slots: { top: string; inFeed: string; anchor: string; sidebar: string };
  placements: AdPlacements;
}

/** An https URL as given, or '' for anything else (empty, http:, javascript:, stray quotes). */
export function httpsUrlOrEmpty(value: string | undefined): string {
  const url = (value ?? '').trim();
  return /^https:\/\/[^\s"'<>]+$/.test(url) ? url : '';
}

export const CONFIG = {
  githubUrl: env.VITE_GITHUB_URL || 'https://github.com/Churious/pokenow',
  /**
   * Support / sponsorship page (GitHub Sponsors, Ko-fi, …). Empty = no link at all,
   * so the footer never points at a sponsorship profile that isn't live yet.
   * Only https URLs are accepted.
   */
  sponsorUrl: httpsUrlOrEmpty(env.VITE_SPONSOR_URL),
  adsense: {
    /** "ca-pub-XXXXXXXXXXXXXXXX". When empty, no ad slots are rendered. */
    client: ((c) => (/^pub-/.test(c) ? `ca-${c}` : c))((env.VITE_ADSENSE_CLIENT || '').trim()),
    slots: {
      top: env.VITE_AD_SLOT_TOP || '',
      inFeed: env.VITE_AD_SLOT_INFEED || '',
      anchor: env.VITE_AD_SLOT_ANCHOR || '',
      sidebar: env.VITE_AD_SLOT_SIDEBAR || '',
    },
    /** In-feed units need the layout key generated in the AdSense UI. */
    inFeedLayoutKey: env.VITE_AD_INFEED_LAYOUT_KEY || '',
    /**
     * Which placements may actually render. Deliberately conservative: a slot id
     * alone is not enough for the top banner or the sticky anchor — the operator
     * must opt in, because pushing the primary content down and covering the
     * bottom of a phone screen are the two placements AdSense reviewers and
     * visitors object to most. In-content units (in-feed, sidebar) stay on when
     * a slot is configured, and either can be switched off explicitly.
     */
    placements: {
      top: env.VITE_AD_TOP_ENABLED === 'true',
      anchor: env.VITE_AD_ANCHOR_ENABLED === 'true',
      inFeed: env.VITE_AD_INFEED_ENABLED !== 'false',
      sidebar: env.VITE_AD_SIDEBAR_ENABLED !== 'false',
    },
  },
  /**
   * Report forms for visitors without a GitHub account (worker/report-worker.js).
   * Both values are needed; without them the site links to the GitHub issue forms instead.
   */
  report: {
    url: (env.VITE_REPORT_URL || '').trim(),
    turnstileSiteKey: (env.VITE_TURNSTILE_SITEKEY || '').trim(),
  },
} as const;

export const REPORTS_ENABLED = Boolean(CONFIG.report.url && CONFIG.report.turnstileSiteKey);

/**
 * True only when ads can actually appear: a publisher id plus a slot id for a
 * placement the operator enabled. Callers use this to keep the site completely
 * ad-free (no loader checks, no ad-blocker note) when only the publisher id is
 * set — e.g. for site verification — or when every configured slot is dormant.
 */
export function hasActiveAdSlots(cfg: AdsenseConfig = CONFIG.adsense): boolean {
  if (!cfg.client) return false;
  const slots: Record<AdPlacement, string> = {
    top: cfg.slots.top,
    anchor: cfg.slots.anchor,
    inFeed: cfg.slots.inFeed,
    sidebar: cfg.slots.sidebar,
  };
  return (Object.keys(slots) as AdPlacement[]).some(
    (placement) => cfg.placements[placement] && Boolean(slots[placement]?.trim()),
  );
}
