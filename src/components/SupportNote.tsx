import { useEffect, useState } from 'react';
import { Heart, X } from 'lucide-react';
import { CONFIG, hasActiveAdSlots } from '../config';
import { useI18n } from '../i18n';
import { useAdBlocked } from '../hooks/useAdBlocked';
import { SUPPORT_NOTE_KEY, WAS_BLOCKED_KEY, isBlocked, supportOutcome, type SupportOutcome } from '../lib/adblock';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* private mode: the note still works for this visit */
  }
}

/**
 * Asks visitors with an ad blocker to allow ads on PokeNow, and says thanks on
 * the first visit after they did.
 *
 * Deliberately restrained and policy-safe:
 *  - It does nothing at all unless `hasActiveAdSlots()` is true: with only a
 *    publisher id (e.g. for AdSense site verification) or a slot that is
 *    configured but switched off, no check runs, no note appears and nothing is
 *    written to storage. `?adcheck` still mounts the developer readout.
 *  - No blocking `<dialog>`: the note is an inline `<aside role="status">`
 *    banner, always dismissible with its close button or "Maybe later", and
 *    closing it hides it for a week (`pokenow:support-note`). It is never a wall.
 *  - Icons are SVG, not emoji: some systems (e.g. Linux without an emoji font)
 *    show emoji as blank boxes.
 *  - Class names avoid "ad" words so cosmetic filters don't hide the card itself.
 */
export function SupportNote() {
  const active = hasActiveAdSlots();
  const debug = typeof location !== 'undefined' && new URLSearchParams(location.search).has('adcheck');

  // Nothing to say and nothing to debug → mount nothing, so the browser checks
  // in useAdBlocked() never run on a site without live ad slots.
  if (!active && !debug) return null;
  return <SupportNoteBody active={active} debug={debug} />;
}

function SupportNoteBody({ active, debug }: { active: boolean; debug: boolean }) {
  const { t } = useI18n();
  const signals = useAdBlocked(400);
  const blocked = isBlocked(signals);
  const [mode, setMode] = useState<SupportOutcome>('none');
  const [howOpen, setHowOpen] = useState(false);

  // Decide once the check has finished — and only when an ad can actually appear.
  useEffect(() => {
    if (!active || !signals) return;
    const outcome = supportOutcome(blocked, read(WAS_BLOCKED_KEY) === '1', read(SUPPORT_NOTE_KEY), Date.now());
    if (blocked) write(WAS_BLOCKED_KEY, '1');
    if (outcome === 'thanks') write(WAS_BLOCKED_KEY, null);
    setMode(outcome);
  }, [active, signals, blocked]);

  const close = () => {
    if (mode === 'ask') write(SUPPORT_NOTE_KEY, String(Date.now()));
    setMode('none');
  };

  // ?adcheck: show the raw check result on screen (for phones without a console). Developer-only, not translated.
  const debugBox = debug && (
    <pre className="fixed top-2 left-2 z-[70] rounded bg-black/90 p-2 text-[11px] leading-tight text-white">
      {signals
        ? `adcheck  blocked=${blocked}\nactive=${active}\nnetwork=${signals.network}\ncosmetic=${signals.cosmetic}\nscript=${signals.script}\nloader=${window.__pokenowAds ?? 'none'}`
        : CONFIG.adsense.client
          ? 'adcheck  running…'
          : 'adcheck  AdSense not configured'}
    </pre>
  );

  return (
    <>
      {debugBox}
      {active && mode !== 'none' && (
        <aside
          role="status"
          aria-labelledby="support-note-title"
          className="mx-auto w-full max-w-4xl px-4 pb-6 lg:max-w-7xl lg:px-6"
        >
          <div className="rounded-lg border border-rule bg-deck px-4 py-3">
            <div className="flex items-start gap-3">
              <Heart
                className={`mt-0.5 size-5 shrink-0 ${mode === 'thanks' ? 'fill-hot text-hot' : 'text-gold'}`}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <h2 id="support-note-title" className="text-sm font-semibold text-ink">
                  {mode === 'thanks' ? t.support.thanksTitle : t.support.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-dim">
                  {mode === 'thanks' ? t.support.thanksBody : t.support.body}
                </p>

                {mode === 'ask' && howOpen && (
                  <ul className="mt-2 space-y-1 text-sm text-ink">
                    <li>{t.support.steps.ublock}</li>
                    <li>{t.support.steps.adguard}</li>
                    <li>{t.support.steps.other}</li>
                  </ul>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  {mode === 'ask' && !howOpen && (
                    <button
                      type="button"
                      onClick={() => setHowOpen(true)}
                      className="text-sm font-medium text-gold underline underline-offset-4 hover:text-ink"
                    >
                      {t.support.how}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={close}
                    className="text-sm text-dim underline underline-offset-4 hover:text-ink"
                  >
                    {mode === 'ask' ? t.support.later : t.support.close}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label={t.support.close}
                className="-m-2 shrink-0 p-2 text-faint hover:text-ink focus-visible:outline-none"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
