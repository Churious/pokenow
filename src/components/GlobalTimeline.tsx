import { useMemo, useState, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Hotspot } from '../types';
import { HOTSPOTS } from '../data/hotspots';
import { useI18n } from '../i18n';
import type { Messages } from '../i18n/types';
import { FEED_SOURCE_URL, type GoEvent, type GoEventKind } from '../lib/schedule';
import { spotHref } from '../lib/routes';
import { formatClock, formatClockShort, getLocalClock, getUtcOffsetLabel } from '../lib/time';
import {
  buildTimelineEntries,
  groupHotspotsByOffset,
  type TimelineEntry,
  type TimelineKind,
} from '../lib/timeline';

const OFFICIAL_NEWS = 'https://pokemongo.com/news';

const CHIP_CLASS =
  'rounded border border-rule px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-dim';
const DETAIL_LINK_CLASS =
  'inline-flex items-center gap-1 text-xs text-faint underline underline-offset-4 hover:text-ink';

function kindLabel(kind: TimelineKind, t: Messages): string {
  switch (kind) {
    case 'raid-hour':
      return t.status.raidHour;
    case 'spotlight':
      return t.status.spotlightHour;
    case 'community-day':
      return t.schedule.kinds.communityDay;
    case 'raid-day':
      return t.schedule.kinds.raidDay;
    default:
      return t.schedule.kinds.event;
  }
}

type FilterKey = GoEventKind | 'all';

const FILTERS: readonly FilterKey[] = ['all', 'raid-hour', 'spotlight', 'raid-day', 'community-day', 'event'];

function filterLabel(key: FilterKey, t: Messages): string {
  switch (key) {
    case 'all':
      return t.list.all;
    case 'raid-hour':
      return t.status.raidHour;
    case 'spotlight':
      return t.status.spotlightHour;
    case 'raid-day':
      return t.schedule.kinds.raidDay;
    case 'community-day':
      return t.schedule.kinds.communityDay;
    default:
      return t.schedule.kinds.event;
  }
}

function OfficialLink({ label }: { label: string }) {
  return (
    <a
      href={OFFICIAL_NEWS}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-4 hover:text-ink"
    >
      {label}
    </a>
  );
}

/** First hotspot of each city, in wave order — one link per place, not per pin. */
function uniqueCities(hotspots: readonly Hotspot[]): Hotspot[] {
  const seen = new Set<string>();
  const out: Hotspot[] = [];
  for (const hotspot of hotspots) {
    if (seen.has(hotspot.city)) continue;
    seen.add(hotspot.city);
    out.push(hotspot);
  }
  return out;
}

function CityLinks({ hotspots }: { hotspots: readonly Hotspot[] }) {
  const cities = uniqueCities(hotspots);

  return (
    <>
      {cities.map((hotspot, i) => (
        <span key={hotspot.id}>
          {i > 0 && <span className="text-faint"> · </span>}
          <a href={spotHref(hotspot.id)} className="underline decoration-rule underline-offset-2 hover:text-ink">
            {hotspot.city}
          </a>
        </span>
      ))}
    </>
  );
}

function phaseLabel(entry: TimelineEntry, now: Date, dur: (seconds: number) => string, t: Messages) {
  const seconds = (ms: number) => Math.max(0, Math.round((ms - now.getTime()) / 1000));
  if (entry.phase === 'live') {
    return { text: t.timeline.liveInYourZone(dur(seconds(entry.endsAt))), className: 'text-gold' };
  }
  if (entry.phase === 'upcoming') {
    return { text: t.timeline.startsInYourZone(dur(seconds(entry.startsAt))), className: 'text-dim' };
  }
  return { text: t.timeline.overElsewhere, className: 'text-dim' };
}

function WaveStrip({ entry, dur, t }: { entry: TimelineEntry; dur: (seconds: number) => string; t: Messages }) {
  return (
    <div className="mt-3">
      <p className="mb-1 text-[11px] uppercase tracking-wide text-faint">{t.timeline.wavesHeading}</p>
      <div className="overflow-x-auto overscroll-x-contain">
        <ol className="flex min-w-max divide-x divide-rule border-y border-rule">
          {entry.waves.map((wave) => {
            const live = wave.phase === 'live';
            const next = wave.phase === 'upcoming' && entry.nextWave?.secondsUntil === wave.secondsUntil;
            return (
              <li
                key={`${wave.offsetMinutes}-${wave.sampleTimeZone}`}
                className={`w-[9.5rem] shrink-0 border-t-2 px-2.5 py-2 ${
                  live ? 'border-gold bg-gold/10' : next ? 'border-peak bg-peak/5' : 'border-transparent'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={`semi-condensed text-xs font-bold ${
                      live ? 'text-gold' : next ? 'text-peak' : 'text-dim'
                    }`}
                  >
                    {wave.offsetLabel}
                  </span>
                  <span
                    className={`text-[10px] uppercase tracking-wide ${
                      live ? 'text-gold' : next ? 'text-peak' : 'text-faint'
                    }`}
                  >
                    {live
                      ? t.timeline.waveLive
                      : next
                        ? t.timeline.waveNext
                        : wave.phase === 'upcoming'
                          ? t.timeline.waveLater
                          : t.timeline.waveEnded}
                  </span>
                </div>
                <p className={`mt-1 text-xs ${live ? 'text-ink' : 'text-dim'}`}>
                  {wave.localStartLabel}–{wave.localEndLabel}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-faint">
                  <CityLinks hotspots={wave.hotspots} />
                </p>
                {wave.phase === 'upcoming' && wave.secondsUntil !== undefined && (
                  <p className="mt-0.5 text-[10px] text-faint">{t.city.inDuration(dur(wave.secondsUntil))}</p>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** Honest fallback when the feed failed, is empty, or has no matching events. */
function WaveReference({
  reason,
  now,
  hotspots,
  t,
}: {
  reason: string;
  now: Date;
  hotspots: readonly Hotspot[];
  t: Messages;
}) {
  const waves = groupHotspotsByOffset(hotspots, now);

  return (
    <div className="border-b border-rule py-5">
      <p className="max-w-prose text-sm text-ink">{reason}</p>
      <p className="mt-1 max-w-prose text-xs text-dim">
        {t.timeline.weeklyFallbackNote} <OfficialLink label={t.schedule.officialNews} />
      </p>

      <p className="mt-4 text-[11px] uppercase tracking-wide text-faint">{t.timeline.wavesHeading}</p>
      <ul className="mt-1 grid gap-x-8 sm:grid-cols-2">
        {waves.map((wave) => (
          <li
            key={wave.offsetMinutes}
            className="flex items-baseline gap-3 border-b border-rule/60 py-1 text-xs last:border-b-0"
          >
            <span className="semi-condensed w-14 shrink-0 font-semibold text-ink">{wave.offsetLabel}</span>
            <span className="w-10 shrink-0 text-dim">{wave.localTimeLabel}</span>
            <span className="min-w-0 text-faint">
              <CityLinks hotspots={wave.hotspots} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface Props {
  now: Date;
  events: readonly GoEvent[] | null;
  feedStatus: 'loading' | 'ready' | 'error';
  /** The feed copy is older than the refresh window. */
  stale?: boolean;
  visitorZone: string;
  hotspots?: readonly Hotspot[];
}

/**
 * Global raid timeline: one feed event projected across time-zone waves, with
 * UTC, visitor-local and hotspot-local clocks. Every number is a schedule or a
 * local-time window — never a measured player count.
 */
export function GlobalTimeline({
  now,
  events,
  feedStatus,
  stale = false,
  visitorZone,
  hotspots = HOTSPOTS,
}: Props) {
  const { t, dur } = useI18n();
  const [filter, setFilter] = useState<FilterKey>('all');

  const allEntries = useMemo(
    () => buildTimelineEntries(events ?? [], hotspots, now, visitorZone),
    [events, hotspots, now, visitorZone],
  );
  const entries = useMemo(
    () => (filter === 'all' ? allEntries : allEntries.filter((entry) => entry.kind === filter)),
    [allEntries, filter],
  );

  const visitorClock = getLocalClock(now, visitorZone);
  const liveNow = allEntries.find((entry) => entry.phase === 'live');
  const nextUp = allEntries.find((entry) => entry.phase === 'upcoming');
  const nextText = liveNow
    ? `${t.city.liveNow} · ${liveNow.event.name}`
    : nextUp
      ? `${nextUp.event.name} · ${dur(Math.max(0, Math.round((nextUp.startsAt - now.getTime()) / 1000)))}`
      : t.timeline.noUpcoming14d;

  let body: ReactNode;
  if (feedStatus === 'loading') {
    body = (
      <p className="border-b border-rule py-6 text-sm text-dim" role="status">
        {t.schedule.loading}
      </p>
    );
  } else if (feedStatus === 'error' || !events || events.length === 0) {
    body = (
      <WaveReference
        reason={feedStatus === 'error' ? t.timeline.feedErrorTitle : t.timeline.feedEmptyTitle}
        now={now}
        hotspots={hotspots}
        t={t}
      />
    );
  } else if (entries.length === 0) {
    body = (
      <p className="border-b border-rule py-6 text-sm text-dim">
        {filter === 'all' ? t.timeline.noUpcoming14d : `${filterLabel(filter, t)} · ${t.timeline.noUpcoming14d}`}.{' '}
        <OfficialLink label={t.schedule.officialNews} />
      </p>
    );
  } else {
    body = (
      <>
        <ul className="divide-y divide-rule border-b border-rule">
          {entries.map((entry) => {
            const phase = phaseLabel(entry, now, dur, t);
            return (
              <li key={entry.event.id} className="py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                    <h3 className="semi-condensed text-base font-bold text-ink">{entry.event.name}</h3>
                    <span className={CHIP_CLASS}>{kindLabel(entry.kind, t)}</span>
                    {entry.isGlobal && (
                      <span className="text-[10px] font-medium uppercase tracking-wide text-faint">
                        {t.timeline.globalInstant}
                      </span>
                    )}
                  </div>
                  <a
                    href={entry.event.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={DETAIL_LINK_CLASS}
                  >
                    {t.schedule.details}
                    <ExternalLink className="size-3" aria-hidden />
                  </a>
                </div>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-xs">
                  <span className="text-dim">
                    <span className="text-faint">{t.nav.utc} </span>
                    {entry.startUtcLabel}–{entry.endUtcLabel}
                  </span>
                  <span className="text-dim">
                    <span className="text-faint">{t.timeline.yourTime} </span>
                    {entry.startLabel}–{entry.endLabel}
                  </span>
                  <span className={phase.className}>{phase.text}</span>
                </div>

                <WaveStrip entry={entry} dur={dur} t={t} />
              </li>
            );
          })}
        </ul>

        <p className="mt-3 max-w-prose text-xs text-faint">
          {t.timeline.footerNote}{' '}
          <a
            href={FEED_SOURCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-ink"
          >
            Leek Duck
          </a>
        </p>
      </>
    );
  }

  return (
    <section aria-labelledby="timeline-title">
      <header className="border-b border-rule pb-3">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <h2 id="timeline-title" className="semi-condensed text-lg font-bold text-ink">
              {t.timeline.title}
            </h2>
            <p className="mt-0.5 max-w-prose text-xs text-dim">{t.timeline.subtitle}</p>
          </div>

          <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-faint">{t.nav.utc}</dt>
              <dd className="condensed text-2xl font-bold text-ink">{formatClock(getLocalClock(now, 'UTC'))}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-faint">{t.timeline.yourTime}</dt>
              <dd className="condensed text-2xl font-bold text-ink">{formatClock(visitorClock)}</dd>
              <dd className="text-[11px] text-faint">{getUtcOffsetLabel(now, visitorZone)}</dd>
            </div>
            <div className="min-w-0 max-w-[16rem]">
              <dt className="text-[11px] uppercase tracking-wide text-faint">
                {liveNow ? t.timeline.now : t.timeline.next}
              </dt>
              <dd className={`truncate text-sm font-medium ${liveNow ? 'text-gold' : 'text-ink'}`}>{nextText}</dd>
            </div>
          </dl>
        </div>
        {stale && <p className="mt-2 text-xs text-gold">{t.timeline.cachedNotice}</p>}
      </header>

      <div
        role="group"
        aria-label={t.timeline.filterAria}
        className="flex flex-wrap gap-1.5 border-b border-rule py-3"
      >
        {FILTERS.map((key) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'border-gold/70 bg-gold/15 text-gold'
                  : 'border-rule text-dim hover:border-dim hover:text-ink'
              }`}
            >
              {filterLabel(key, t)}
            </button>
          );
        })}
      </div>

      {body}

      {feedStatus === 'ready' && !!events && events.length > 0 && entries.length > 0 && (
        <p className="mt-2 text-[11px] text-faint">
          {t.timeline.summaryLine(entries.length, formatClockShort(visitorClock))}
        </p>
      )}
    </section>
  );
}
