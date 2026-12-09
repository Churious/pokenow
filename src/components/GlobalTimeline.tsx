import { useMemo, useState, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Hotspot } from '../types';
import { HOTSPOTS } from '../data/hotspots';
import { useI18n } from '../i18n';
import { FEED_SOURCE_URL, type GoEvent, type GoEventKind } from '../lib/schedule';
import { spotHref } from '../lib/routes';
import { formatClock, formatClockShort, getLocalClock, getUtcOffsetLabel } from '../lib/time';
import {
  buildTimelineEntries,
  groupHotspotsByOffset,
  TIMELINE_HORIZON_DAYS,
  type TimelineEntry,
  type TimelineKind,
} from '../lib/timeline';

const OFFICIAL_NEWS = 'https://pokemongo.com/news';

const CHIP_CLASS =
  'rounded border border-rule px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-dim';
const DETAIL_LINK_CLASS =
  'inline-flex items-center gap-1 text-xs text-faint underline underline-offset-4 hover:text-ink';

const KIND_LABEL: Record<TimelineKind, string> = {
  'raid-hour': 'Raid Hour',
  spotlight: 'Spotlight Hour',
  'community-day': 'Community Day',
  'raid-day': 'Raid Day',
  event: 'Event',
};

type FilterKey = GoEventKind | 'all';

const FILTERS: readonly { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'raid-hour', label: 'Raid Hour' },
  { key: 'spotlight', label: 'Spotlight Hour' },
  { key: 'raid-day', label: 'Raid Day' },
  { key: 'community-day', label: 'Community Day' },
  { key: 'event', label: 'Events' },
];

const OFFICIAL_LINK = (
  <a
    href={OFFICIAL_NEWS}
    target="_blank"
    rel="noopener noreferrer"
    className="underline underline-offset-4 hover:text-ink"
  >
    Official Pokémon GO news
  </a>
);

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

function phaseLabel(entry: TimelineEntry, now: Date, dur: (seconds: number) => string) {
  const seconds = (ms: number) => Math.max(0, Math.round((ms - now.getTime()) / 1000));
  if (entry.phase === 'live') {
    return { text: `Live in your zone · ends in ${dur(seconds(entry.endsAt))}`, className: 'text-gold' };
  }
  if (entry.phase === 'upcoming') {
    return { text: `Starts in your zone in ${dur(seconds(entry.startsAt))}`, className: 'text-dim' };
  }
  return { text: 'Over in your zone · still running further west', className: 'text-dim' };
}

function WaveStrip({ entry, dur }: { entry: TimelineEntry; dur: (seconds: number) => string }) {
  return (
    <div className="mt-3">
      <p className="mb-1 text-[11px] uppercase tracking-wide text-faint">Time-zone waves</p>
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
                    {live ? 'Live' : next ? 'Next' : wave.phase === 'upcoming' ? 'Later' : 'Ended'}
                  </span>
                </div>
                <p className={`mt-1 text-xs ${live ? 'text-ink' : 'text-dim'}`}>
                  {wave.localStartLabel}–{wave.localEndLabel}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-faint">
                  <CityLinks hotspots={wave.hotspots} />
                </p>
                {wave.phase === 'upcoming' && wave.secondsUntil !== undefined && (
                  <p className="mt-0.5 text-[10px] text-faint">in {dur(wave.secondsUntil)}</p>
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
function WaveReference({ reason, now, hotspots }: { reason: string; now: Date; hotspots: readonly Hotspot[] }) {
  const waves = groupHotspotsByOffset(hotspots, now);

  return (
    <div className="border-b border-rule py-5">
      <p className="max-w-prose text-sm text-ink">{reason}</p>
      <p className="mt-1 max-w-prose text-xs text-dim">
        Without the live feed the site falls back to the standard weekly local-time windows. Special weeks can
        change them — {OFFICIAL_LINK} is the source of truth.
      </p>

      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <li className="flex items-baseline gap-2">
          <span className="text-xs text-faint">Wed</span>
          <span className="font-medium text-ink">Raid Hour</span>
          <span className="text-dim">18:00–19:00 local</span>
        </li>
        <li className="flex items-baseline gap-2">
          <span className="text-xs text-faint">Thu</span>
          <span className="font-medium text-ink">Spotlight Hour</span>
          <span className="text-dim">18:00–19:00 local</span>
        </li>
      </ul>

      <p className="mt-4 text-[11px] uppercase tracking-wide text-faint">Time-zone reference now</p>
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
  const { dur } = useI18n();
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
    ? `Live now · ${liveNow.event.name}`
    : nextUp
      ? `${nextUp.event.name} · ${dur(Math.max(0, Math.round((nextUp.startsAt - now.getTime()) / 1000)))}`
      : 'No event in the next 14 days';

  let body: ReactNode;
  if (feedStatus === 'loading') {
    body = (
      <p className="border-b border-rule py-6 text-sm text-dim" role="status">
        Loading the community event schedule…
      </p>
    );
  } else if (feedStatus === 'error' || !events || events.length === 0) {
    body = (
      <WaveReference
        reason={
          feedStatus === 'error'
            ? 'The live community schedule could not be loaded. This is a failed feed request, not an empty calendar.'
            : 'The community schedule loaded without any usable events.'
        }
        now={now}
        hotspots={hotspots}
      />
    );
  } else if (entries.length === 0) {
    body = (
      <p className="border-b border-rule py-6 text-sm text-dim">
        No {filter === 'all' ? '' : `${FILTERS.find((f) => f.key === filter)?.label} `}events scheduled in the
        next {TIMELINE_HORIZON_DAYS} days. {OFFICIAL_LINK}
      </p>
    );
  } else {
    body = (
      <>
        <ul className="divide-y divide-rule border-b border-rule">
          {entries.map((entry) => {
            const phase = phaseLabel(entry, now, dur);
            return (
              <li key={entry.event.id} className="py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                    <h3 className="semi-condensed text-base font-bold text-ink">{entry.event.name}</h3>
                    <span className={CHIP_CLASS}>{KIND_LABEL[entry.kind]}</span>
                    {entry.isGlobal && (
                      <span className="text-[10px] font-medium uppercase tracking-wide text-faint">
                        Global instant
                      </span>
                    )}
                  </div>
                  <a
                    href={entry.event.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={DETAIL_LINK_CLASS}
                  >
                    Details
                    <ExternalLink className="size-3" aria-hidden />
                  </a>
                </div>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-xs">
                  <span className="text-dim">
                    <span className="text-faint">UTC </span>
                    {entry.startUtcLabel}–{entry.endUtcLabel}
                  </span>
                  <span className="text-dim">
                    <span className="text-faint">Your time </span>
                    {entry.startLabel}–{entry.endLabel}
                  </span>
                  <span className={phase.className}>{phase.text}</span>
                </div>

                <WaveStrip entry={entry} dur={dur} />
              </li>
            );
          })}
        </ul>

        <p className="mt-3 max-w-prose text-xs text-faint">
          Times use your browser's IANA zone and follow daylight saving. Local-time events run at the same
          wall-clock hour in every zone; global events run at one instant. Community schedule from{' '}
          <a
            href={FEED_SOURCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-ink"
          >
            Leek Duck
          </a>{' '}
          (unofficial) — not measured live player activity.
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
              Global raid timeline
            </h2>
            <p className="mt-0.5 max-w-prose text-xs text-dim">
              The same event, wave by wave. Local-time events roll east to west; global events start everywhere
              at once.
            </p>
          </div>

          <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-faint">UTC</dt>
              <dd className="condensed text-2xl font-bold text-ink">{formatClock(getLocalClock(now, 'UTC'))}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-faint">Your time</dt>
              <dd className="condensed text-2xl font-bold text-ink">{formatClock(visitorClock)}</dd>
              <dd className="text-[11px] text-faint">{getUtcOffsetLabel(now, visitorZone)}</dd>
            </div>
            <div className="min-w-0 max-w-[16rem]">
              <dt className="text-[11px] uppercase tracking-wide text-faint">{liveNow ? 'Now' : 'Next'}</dt>
              <dd className={`truncate text-sm font-medium ${liveNow ? 'text-gold' : 'text-ink'}`}>{nextText}</dd>
            </div>
          </dl>
        </div>
        {stale && <p className="mt-2 text-xs text-gold">Showing a cached copy of the community schedule.</p>}
      </header>

      <div
        role="group"
        aria-label="Filter events by type"
        className="flex flex-wrap gap-1.5 border-b border-rule py-3"
      >
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'border-gold/70 bg-gold/15 text-gold'
                  : 'border-rule text-dim hover:border-dim hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {body}

      {feedStatus === 'ready' && !!events && events.length > 0 && entries.length > 0 && (
        <p className="mt-2 text-[11px] text-faint">
          {entries.length} event{entries.length === 1 ? '' : 's'} · {TIMELINE_HORIZON_DAYS}-day horizon ·{' '}
          {formatClockShort(visitorClock)} your time
        </p>
      )}
    </section>
  );
}
