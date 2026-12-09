import { useEffect, useRef } from 'react';
import { CONFIG, type AdPlacement } from '../config';
import { useI18n } from '../i18n';

/**
 * Google AdSense slot.
 *
 * Policy-minded defaults (accidental clicks are the #1 cause of AdSense strikes):
 *  - Every slot is wrapped in generous vertical margins and labelled "Advertisement",
 *    so it can never be mistaken for app content or sit flush against a button.
 *  - Height is reserved up front to avoid layout shift (CLS) pushing buttons under
 *    the user's thumb while an ad loads.
 *  - Display and in-feed units get a hairline top/bottom rule: an ad then reads as a
 *    bordered block, never as another interactive spot row.
 *  - Nothing is rendered (and nothing is pushed to `adsbygoogle`) unless the
 *    placement is enabled in CONFIG.adsense.placements, a publisher id and a slot
 *    id exist, and the caller says the current screen has real content.
 *  - `eligible={false}` is the content guard: loading, empty, error, thin and 404
 *    views show no ad at all (AdSense: no ads on screens without publisher content).
 */

const SCRIPT_ID = 'adsbygoogle-js';

function ensureAdSenseScript(client: string) {
  if (document.getElementById(SCRIPT_ID)) return;
  const s = document.createElement('script');
  s.id = SCRIPT_ID;
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.appendChild(s);
}

type Variant =
  /** Responsive display banner (top of page, opt-in). */
  | 'display'
  /** Native in-feed unit (between hero and list). */
  | 'in-feed'
  /** Fixed 300×50 unit for the sticky anchor (≤300px wide per AdSense sticky rules, opt-in). */
  | 'anchor'
  /** Fixed 300×250 unit for the desktop sidebar (≤300px wide, so it may be sticky). */
  | 'sidebar';

/** Each variant is tied to exactly one config placement flag. */
const PLACEMENT: Record<Variant, AdPlacement> = {
  display: 'top',
  'in-feed': 'inFeed',
  anchor: 'anchor',
  sidebar: 'sidebar',
};

interface Props {
  slot: string;
  variant?: Variant;
  /** Required by AdSense for in-feed units. */
  layoutKey?: string;
  className?: string;
  /** Hide the "Advertisement" label (only for the anchor, which has its own frame). */
  hideLabel?: boolean;
  /**
   * Content guard. Pass `false` for loading, empty, error, thin or 404 screens so
   * no ad request is made and no slot space is reserved.
   */
  eligible?: boolean;
}

const RESERVED_HEIGHT: Record<Variant, string> = {
  display: 'min-h-[100px] md:min-h-[90px]',
  'in-feed': 'min-h-[120px]',
  anchor: 'h-[50px]',
  sidebar: 'h-[250px]',
};

export function AdBanner({ slot, variant = 'display', layoutKey, className = '', hideLabel, eligible = true }: Props) {
  const client = CONFIG.adsense.client;
  const placementEnabled = CONFIG.adsense.placements[PLACEMENT[variant]];
  const enabled = Boolean(eligible && placementEnabled && client && slot);
  const pushed = useRef(false);
  const { t } = useI18n();

  useEffect(() => {
    if (!enabled || pushed.current) return;
    ensureAdSenseScript(client);
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true; // guard against React StrictMode double-invocation
    } catch {
      /* ad blockers or duplicate pushes — fail silently */
    }
  }, [enabled, client]);

  // No publisher id / disabled placement / no slot id / ineligible screen → nothing at all.
  if (!enabled) return null;

  const insProps: Record<string, string> =
    variant === 'in-feed'
      ? { 'data-ad-format': 'fluid', ...(layoutKey ? { 'data-ad-layout-key': layoutKey } : {}) }
      : variant === 'anchor' || variant === 'sidebar'
        ? {}
        : { 'data-ad-format': 'auto', 'data-full-width-responsive': 'true' };

  // In-content units are framed by a hairline rule so they cannot look like a spot row or button.
  const framed = variant === 'display' || variant === 'in-feed';

  return (
    <aside
      aria-label={t.ads.label}
      className={`w-full ${framed ? 'my-6 border-y border-rule/60 py-3' : ''} ${className}`.trim()}
    >
      {!hideLabel && <p className="mb-1 text-xs text-faint">{t.ads.label}</p>}
      <div className={`flex w-full items-center justify-center overflow-hidden ${RESERVED_HEIGHT[variant]}`}>
        <ins
          className="adsbygoogle"
          style={
            variant === 'anchor'
              ? { display: 'inline-block', width: 300, height: 50 }
              : variant === 'sidebar'
                ? { display: 'inline-block', width: 300, height: 250 }
                : { display: 'block', width: '100%' }
          }
          data-ad-client={client}
          data-ad-slot={slot}
          {...insProps}
        />
      </div>
    </aside>
  );
}
