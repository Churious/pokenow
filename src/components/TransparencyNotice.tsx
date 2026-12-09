import { useId } from 'react';
import { ExternalLink } from 'lucide-react';
import type { DataTransparency } from '../types';
import { useI18n } from '../i18n';

/**
 * Reusable honesty block: where a number comes from, how fresh it is, and what
 * it cannot tell you. Shared by schedule, ranking, cooldown and report views.
 *
 * A missing timestamp is simply omitted — the build time is never used as a
 * stand-in for "last verified".
 */

const STATUS: Record<DataTransparency['status'], { label: string; className: string }> = {
  live: { label: 'Live', className: 'border-peak/60 bg-peak/10 text-peak' },
  cached: { label: 'Cached', className: 'border-rule bg-deck text-gold' },
  stale: { label: 'Stale', className: 'border-hot/60 bg-hot/10 text-hot' },
  fallback: { label: 'Fallback', className: 'border-rule bg-deck text-dim' },
  unavailable: { label: 'Unavailable', className: 'border-rule bg-night text-faint' },
};

/** "2026-11-30" → a readable date; full timestamps are kept in their own zone. */
function verifiedLabel(value: string, locale: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    ...(dateOnly ? { timeZone: 'UTC' } : {}),
  }).format(date);
}

interface Props {
  info: DataTransparency;
  /** Tighter spacing for sidebars and inline panels. */
  compact?: boolean;
  className?: string;
}

export function TransparencyNotice({ info, compact = false, className = '' }: Props) {
  const { locale } = useI18n();
  const headingId = useId();
  const status = STATUS[info.status];
  const linkable = info.sourceUrl.startsWith('https://');

  const fetched =
    info.lastFetchedAt === undefined || !Number.isFinite(info.lastFetchedAt)
      ? null
      : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
          new Date(info.lastFetchedAt),
        );
  const verified = info.lastVerified ? verifiedLabel(info.lastVerified, locale) : null;

  return (
    <section
      aria-labelledby={headingId}
      className={`min-w-0 rounded-md border border-rule bg-deck/60 ${compact ? 'p-3' : 'p-4 sm:p-5'} ${className}`.trim()}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
        <h3 id={headingId} className="semi-condensed text-sm font-bold text-ink">
          Data &amp; method
        </h3>
        <span
          className={
            `inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${status.className}`
          }
        >
          {status.label}
        </span>
      </div>

      <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5 text-xs">
        <div className="flex min-w-0 max-w-full items-baseline gap-1.5">
          <dt className="shrink-0 text-faint">Source</dt>
          <dd className="min-w-0 break-words text-ink">
            {linkable ? (
              <a
                href={info.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline break-words underline underline-offset-4 hover:text-gold"
              >
                {info.source}
                <ExternalLink className="ml-1 inline size-3 align-[-1px]" aria-hidden />
              </a>
            ) : (
              info.source
            )}
          </dd>
        </div>
        {fetched && (
          <div className="flex min-w-0 max-w-full items-baseline gap-1.5">
            <dt className="shrink-0 text-faint">Last fetched</dt>
            <dd className="min-w-0 text-ink">{fetched}</dd>
          </div>
        )}
        {verified && (
          <div className="flex min-w-0 max-w-full items-baseline gap-1.5">
            <dt className="shrink-0 text-faint">Last verified</dt>
            <dd className="min-w-0 text-ink">{verified}</dd>
          </div>
        )}
      </dl>

      <div className={compact ? 'mt-2 space-y-1.5' : 'mt-3 space-y-2'}>
        <p className="max-w-prose [overflow-wrap:anywhere] text-xs text-dim">
          <span className="font-medium text-ink">Method: </span>
          {info.methodology}
        </p>
        <p className="max-w-prose [overflow-wrap:anywhere] text-xs text-faint">
          <span className="font-medium text-dim">Limitations: </span>
          {info.limitations}
        </p>
      </div>
    </section>
  );
}
