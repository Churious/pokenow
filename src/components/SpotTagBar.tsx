import { CalendarClock, CloudSun, Flame, type LucideIcon } from 'lucide-react';
import { useI18n } from '../i18n';
import { useToast } from './Toast';
import {
  hasMinimumSample,
  latestTagTimestamp,
  MIN_REPORT_SAMPLES,
  SPOT_TAG_KINDS,
  tagFreshness,
  TAG_TTL_MS,
  type SpotTagEntry,
  type SpotTagKind,
  type SpotVoteOutcome,
  type TagFreshness,
} from '../lib/tags';

interface Props {
  spotId: string;
  entries?: Partial<Record<SpotTagKind, SpotTagEntry>>;
  onVote: (spotId: string, tag: SpotTagKind) => Promise<SpotVoteOutcome>;
  compact?: boolean;
  /** Detailed, honest check-in block for a spot page (sample size, freshness, notice). */
  showDetails?: boolean;
  /** Injectable clock for tests / server-rendered snapshots. */
  nowMs?: number;
}

const TTL_MINUTES = Math.round(TAG_TTL_MS / 60_000);

const KIND_STYLES: Record<SpotTagKind, { Icon: LucideIcon; active: string }> = {
  busy: { Icon: Flame, active: 'border-hot/50 bg-hot/10 text-hot hover:border-hot' },
  weather: { Icon: CloudSun, active: 'border-peak/50 bg-peak/10 text-peak hover:border-peak' },
  event: { Icon: CalendarClock, active: 'border-gold/50 bg-gold/10 text-gold hover:border-gold' },
};

function freshnessLabel(freshness: TagFreshness, ageMs: number): string {
  if (freshness === 'fresh') return 'Fresh';
  if (freshness === 'expired') return 'Expired';
  const minutes = Math.max(1, Math.round(ageMs / 60_000));
  return `Older · ${minutes}m ago`;
}

/**
 * Anonymous community check-ins for one spot. A single tap is never shown as
 * crowd consensus: counts below MIN_REPORT_SAMPLES carry an "unverified" cue,
 * and `showDetails` adds the sample size, age and an explicit disclaimer.
 */
export function SpotTagBar({ spotId, entries, onVote, compact = false, showDetails = false, nowMs }: Props) {
  const { t } = useI18n();
  const toast = useToast();
  const now = nowMs ?? Date.now();

  const labelFor = (kind: SpotTagKind): string => {
    if (kind === 'busy') return t.livePulse.busy;
    if (kind === 'weather') return t.livePulse.weather;
    // No dedicated key yet (the i18n contract is frozen for this change): the event name is translated.
    return t.schedule.kinds.event;
  };

  const handleVote = async (tag: SpotTagKind) => {
    const res = await onVote(spotId, tag);
    if (res === 'voted') toast.show(t.livePulse.tagRecorded);
    else if (res === 'cooldown') toast.show(t.livePulse.tagCooldown);
    else if (res === 'disabled') toast.show(t.report.errors.network);
    else toast.show(t.report.errors.generic);
  };

  const baseBtn = compact
    ? 'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition active:translate-y-px'
    : 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition active:translate-y-px';

  const renderButton = (kind: SpotTagKind) => {
    const entry = entries?.[kind];
    const freshness = tagFreshness(entry, now);
    const live = freshness === 'fresh' || freshness === 'aging';
    // Expired reports (over an hour old) count as no activity, never as a stale tally.
    const count = live ? (entry?.count ?? 0) : 0;
    const lowSample = count > 0 && !hasMinimumSample(entry, MIN_REPORT_SAMPLES);
    const label = labelFor(kind);
    const { Icon } = KIND_STYLES[kind];
    return (
      <button
        key={kind}
        type="button"
        onClick={() => void handleVote(kind)}
        title={
          lowSample
            ? `${count}/${MIN_REPORT_SAMPLES} reports — unverified, low sample`
            : count > 0
              ? `${count} community reports`
              : undefined
        }
        aria-label={
          count > 0
            ? `${label} — ${count} community report${count === 1 ? '' : 's'}${lowSample ? ' (unverified)' : ''}`
            : `${label} — add a check-in`
        }
        className={`${baseBtn} ${
          live ? KIND_STYLES[kind].active : 'border-rule bg-deck/60 text-dim hover:border-dim hover:text-ink'
        }`}
      >
        <Icon className="size-3.5 shrink-0" aria-hidden />
        <span>{label}</span>
        {count > 0 && (
          <span className="flex items-baseline gap-1 tabular-nums font-bold">
            {count}
            {lowSample ? (
              <span className="text-[9px] font-normal opacity-70" aria-hidden>
                unverified
              </span>
            ) : null}
          </span>
        )}
      </button>
    );
  };

  if (!showDetails) {
    return <div className="flex flex-wrap items-center gap-1.5">{SPOT_TAG_KINDS.map(renderButton)}</div>;
  }

  const rows = SPOT_TAG_KINDS.flatMap((kind) => {
    const entry = entries?.[kind];
    if (!entry || !(entry.count > 0) || tagFreshness(entry, now) === 'expired') return [];
    return [{ kind, entry }];
  });
  const latest = latestTagTimestamp(entries);

  return (
    <section className="rounded-xl border border-rule bg-deck/40 p-3">
      <h3 className="text-sm font-semibold text-ink">
        {`Community activity check-ins (unverified, expires in ${TTL_MINUTES} min)`}
      </h3>
      <p className="mt-1 text-xs text-dim">
        Anonymous taps from other visitors, not confirmed by the maintainer. They never change the ranking.
      </p>

      {rows.length === 0 || latest === null ? (
        <p className="mt-2 text-xs text-dim">No recent community reports in the last hour.</p>
      ) : (
        <ul className="mt-2 space-y-1 text-xs">
          {rows.map(({ kind, entry }) => {
            const freshness = tagFreshness(entry, now);
            const lowSample = !hasMinimumSample(entry, MIN_REPORT_SAMPLES);
            return (
              <li key={kind} className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="font-medium text-ink">{labelFor(kind)}</span>
                <span className="text-dim">
                  {entry.count} {entry.count === 1 ? 'report' : 'reports'}
                </span>
                <span className="text-dim">· {freshnessLabel(freshness, now - entry.updatedAt)}</span>
                {lowSample && (
                  <span className="font-medium text-gold">
                    {`Unverified community reports · Low sample (${entry.count}/${MIN_REPORT_SAMPLES})`}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-1.5">{SPOT_TAG_KINDS.map(renderButton)}</div>
      <p className="mt-2 text-[11px] text-dim">
        {`Reports stay for ${TTL_MINUTES} minutes. Counts are reported by visitors and are not verified.`}
      </p>
    </section>
  );
}
