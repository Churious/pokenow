import { useId } from 'react';
import { ExternalLink } from 'lucide-react';
import type { DataTransparency } from '../types';
import { useI18n } from '../i18n';
import type { Messages } from '../i18n/types';

/**
 * Reusable honesty block: where a number comes from, how fresh it is, and what
 * it cannot tell you. Shared by schedule, ranking, cooldown and report views.
 *
 * A missing timestamp is simply omitted — the build time is never used as a
 * stand-in for "last verified".
 */

function localizedCopy(info: DataTransparency, t: Messages): { source: string; methodology: string; limitations: string } {
  const cards = t.transparency.cards;
  switch (info.id) {
    case 'ranking': {
      const sched = info.meta?.scheduleStatus ?? (info.status === 'live' ? 'feed' : 'fallback-weekly');
      const prefix =
        sched === 'feed-empty'
          ? `${cards.ranking.feedEmptyPrefix} `
          : sched === 'fallback-weekly'
            ? `${cards.ranking.feedFallbackPrefix} `
            : '';
      return {
        source: sched === 'feed' ? cards.ranking.sourceFeed : cards.ranking.sourceFallback,
        methodology: cards.ranking.methodology,
        limitations: `${prefix}${cards.ranking.limitations}`,
      };
    }
    case 'events': {
      let methodology = cards.events.methodology;
      if (info.status === 'unavailable' && info.meta?.refreshFailed) {
        methodology += info.meta.errorMessage
          ? ` ${cards.events.refreshFailed} (${info.meta.errorMessage})`
          : ` ${cards.events.refreshFailed}`;
      } else if (typeof info.meta?.eventCount === 'number') {
        methodology += ` ${cards.events.loadedCount(info.meta.eventCount)}`;
        if (info.status === 'stale') {
          methodology += ` ${info.meta.refreshFailed ? cards.events.staleFailed : cards.events.stalePending}`;
        }
      }
      return {
        source: cards.events.source,
        methodology,
        limitations: cards.events.limitations,
      };
    }
    case 'cooldown':
      return {
        source: cards.cooldown.source,
        methodology: cards.cooldown.methodology,
        limitations: cards.cooldown.limitations,
      };
    case 'community-reports': {
      const enabled = info.meta?.workerEnabled ?? info.status === 'live';
      return {
        source: enabled ? cards.communityReports.sourceWorker : cards.communityReports.sourceGithub,
        methodology: enabled ? cards.communityReports.methodologyWorker : cards.communityReports.methodologyGithub,
        limitations: cards.communityReports.limitations,
      };
    }
  }
}

const STATUS: Record<DataTransparency['status'], string> = {
  live: 'border-peak/60 bg-peak/10 text-peak',
  cached: 'border-rule bg-deck text-gold',
  stale: 'border-hot/60 bg-hot/10 text-hot',
  fallback: 'border-rule bg-deck text-dim',
  unavailable: 'border-rule bg-night text-faint',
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
  const { t, locale } = useI18n();
  const headingId = useId();
  const statusClass = STATUS[info.status];
  const statusLabel = t.transparency.status[info.status];
  const linkable = info.sourceUrl.startsWith('https://');
  const copy = localizedCopy(info, t);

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
          {t.transparency.title}
        </h3>
        <span
          className={
            `inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${statusClass}`
          }
        >
          {statusLabel}
        </span>
      </div>

      <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5 text-xs">
        <div className="flex min-w-0 max-w-full items-baseline gap-1.5">
          <dt className="shrink-0 text-faint">{t.transparency.source}</dt>
          <dd className="min-w-0 break-words text-ink">
            {linkable ? (
              <a
                href={info.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline break-words underline underline-offset-4 hover:text-gold"
              >
                {copy.source}
                <ExternalLink className="ml-1 inline size-3 align-[-1px]" aria-hidden />
              </a>
            ) : (
              copy.source
            )}
          </dd>
        </div>
        {fetched && (
          <div className="flex min-w-0 max-w-full items-baseline gap-1.5">
            <dt className="shrink-0 text-faint">{t.transparency.lastFetched}</dt>
            <dd className="min-w-0 text-ink">{fetched}</dd>
          </div>
        )}
        {verified && (
          <div className="flex min-w-0 max-w-full items-baseline gap-1.5">
            <dt className="shrink-0 text-faint">{t.transparency.lastVerified}</dt>
            <dd className="min-w-0 text-ink">{verified}</dd>
          </div>
        )}
      </dl>

      <div className={compact ? 'mt-2 space-y-1.5' : 'mt-3 space-y-2'}>
        <p className="max-w-prose [overflow-wrap:anywhere] text-xs text-dim">
          <span className="font-medium text-ink">{t.transparency.method} </span>
          {copy.methodology}
        </p>
        <p className="max-w-prose [overflow-wrap:anywhere] text-xs text-faint">
          <span className="font-medium text-dim">{t.transparency.limitations} </span>
          {copy.limitations}
        </p>
      </div>
    </section>
  );
}
