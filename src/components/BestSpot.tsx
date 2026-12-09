import { useState } from 'react';
import type { ScoredHotspot, TravelState } from '../types';
import type { SpotTagKind, SpotTagsMap } from '../lib/tags';
import { formatClock, getUtcOffsetLabel } from '../lib/time';
import { formatCoords } from '../lib/geo';
import { methodologyHref, spotHref } from '../lib/routes';
import { useI18n } from '../i18n';
import type { Messages } from '../i18n/types';
import { CopyCoordsButton } from './CopyCoordsButton';
import { StatusMark, eventName } from './StatusBadge';
import { Dial } from './Dial';
import { SpotTagBar } from './SpotTagBar';

function arrivalSentence(s: ScoredHotspot, t: Messages, dur: (n: number) => string): string {
  const { plan } = s;
  if (plan.waitSeconds > 0) {
    const wait = dur(plan.waitSeconds);
    if (plan.arrivalTier === 'golden') return t.best.readyGolden(wait, eventName(t, plan.arrivalEventLabel));
    if (plan.arrivalTier === 'peak') return t.best.readyPeak(wait);
    return t.best.readyUpcoming(wait, dur(plan.secondsUntilUsable));
  }
  if (s.tier === 'golden') return t.best.endsIn(eventName(t, s.eventLabel), dur(s.secondsLeftInWindow));
  if (s.tier === 'peak')
    return s.nextWindow === 'golden'
      ? t.best.peakThenGolden(dur(s.secondsUntilNextWindow))
      : t.best.peakEndsIn(dur(s.secondsLeftInWindow));
  return t.best.allQuiet(dur(s.plan.secondsUntilUsable));
}

/** Plain-language reason, separating a schedule fact from a local-time estimate. */
function reasonText(s: ScoredHotspot, dur: (n: number) => string): string {
  const reason = s.reason;
  if (!reason) return 'Ranked from each hotspot’s local clock and the community event schedule.';

  if (reason.kind === 'golden-estimate') {
    return reason.endsInSeconds !== undefined
      ? `The 18:00–19:00 local evening window is open, ${dur(reason.endsInSeconds)} left. No scheduled event is confirmed for this date.`
      : 'The 18:00–19:00 local evening window is open. No scheduled event is confirmed for this date.';
  }
  if (reason.kind === 'peak-estimate') {
    return reason.endsInSeconds !== undefined
      ? `Inside the 11:00–20:00 local peak window, ${dur(reason.endsInSeconds)} left.`
      : 'Inside the 11:00–20:00 local peak window.';
  }
  if (reason.kind === 'upcoming-estimate') {
    return `No window is open now; this spot reaches its next one first, in ${dur(reason.startsInSeconds ?? s.secondsUntilNextWindow)}.`;
  }

  const name =
    reason.kind === 'raid-hour'
      ? 'Raid Hour'
      : reason.kind === 'spotlight-hour'
        ? 'Spotlight Hour'
        : (reason.eventName ?? 'A scheduled event');
  if (reason.endsInSeconds !== undefined) return `${name} is scheduled now, ${dur(reason.endsInSeconds)} left.`;
  if (reason.startsInSeconds !== undefined) return `${name} starts in ${dur(reason.startsInSeconds)}.`;
  return `${name} is scheduled now.`;
}

/** What the ranking actually reads, in the order the engine applies it. */
function dataBasisLabel(s: ScoredHotspot): string {
  const basis = s.reason?.dataBasis;
  if (basis === 'event-schedule') return 'Event schedule + local-time estimate';
  if (basis === 'schedule-plus-estimate') return 'Weekly event pattern + local-time estimate';
  return 'Local-time estimate only';
}

const TIE_BREAKER_TEXT = {
  'scheduled-event': 'a scheduled event outranks a local-time estimate',
  tier: 'a higher arrival tier won',
  'soonest-window': 'its next window opens sooner',
  'shorter-wait': 'it has the shorter cooldown wait',
  'closer-distance': 'it is closer to your last action',
  'alphabetical-id': 'the inputs were identical, so the stable id decided',
} as const;

function WhyRecommended({ best }: { best: ScoredHotspot }) {
  const { dur } = useI18n();
  const tie = best.reason?.tieBreaker;

  return (
    <div className="mt-4 max-w-prose border-l-2 border-rule pl-3 text-xs leading-relaxed">
      <p className="text-[11px] font-bold tracking-wide text-faint uppercase">Why recommended</p>
      <dl className="mt-1.5 space-y-1">
        <div className="flex flex-wrap gap-x-2">
          <dt className="shrink-0 text-dim">Reason</dt>
          <dd className="min-w-0 text-ink">{reasonText(best, dur)}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="shrink-0 text-dim">Data basis</dt>
          <dd className="min-w-0 text-ink">{dataBasisLabel(best)}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="shrink-0 text-dim">Live player activity</dt>
          <dd className="min-w-0 text-ink">Not available. PokeNow measures no player counts or lobby sizes.</dd>
        </div>
        {tie && (
          <div className="flex flex-wrap gap-x-2">
            <dt className="shrink-0 text-dim">Tie-breaker</dt>
            <dd className="min-w-0 text-dim">
              Ahead of the next spot because {TIE_BREAKER_TEXT[tie]}.
            </dd>
          </div>
        )}
      </dl>
      <a href={methodologyHref} className="mt-1.5 inline-block font-medium text-ink underline underline-offset-4 hover:text-gold">
        How ranking works
      </a>
    </div>
  );
}

/** The recommendation: the 24-hour dial plus the best spot's details. */
export function BestSpot({
  ranked,
  now,
  travel,
  tags,
  onVoteTag,
}: {
  ranked: ScoredHotspot[];
  now: Date;
  travel: TravelState;
  tags?: SpotTagsMap;
  onVoteTag?: (spotId: string, tag: SpotTagKind) => Promise<'voted' | 'cooldown'>;
}) {
  const { t, dur, num, weekday } = useI18n();
  const [showCopyHint, setShowCopyHint] = useState(false);
  const best = ranked[0];
  if (!best) return null;
  const { hotspot, clock } = best;
  const origin =
    travel.mode === 'free'
      ? null
      : travel.origin.label === 'your last spot'
        ? t.travel.yourLastSpot
        : travel.origin.label;

  const handleCopied = () => {
    setShowCopyHint(true);
    window.setTimeout(() => setShowCopyHint(false), 5000);
  };

  return (
    <section
      aria-labelledby="best-title"
      className="relative py-3 md:grid md:grid-cols-[340px_1fr] md:items-center md:gap-10 md:py-6 xl:grid-cols-[380px_1fr] xl:py-10"
    >
      {/* Phones: a small dial beside the name so the answer and the tabs fit the first screen. */}
      <div className="absolute top-3 right-0 w-[6.25rem] rounded-full bg-deck p-1 sm:w-36 md:static md:mx-auto md:w-full md:max-w-[340px] md:p-2 xl:max-w-[380px]">
        <Dial ranked={ranked} bestId={hotspot.id} label={t.best.dialLabel} />
      </div>

      <div className="min-w-0">
        {/* Keep the heading clear of the small phone dial in the top-right corner. */}
        <div className="pr-28 sm:pr-40 md:pr-0">
        <p className="text-sm text-dim">{origin ? t.best.from(origin) : t.best.now}</p>
        <h1
          id="best-title"
          className="condensed mt-1 text-5xl leading-[0.9] font-black break-words text-ink sm:text-6xl md:text-7xl xl:text-8xl"
        >
          <a href={spotHref(hotspot.id)} className="hover:underline hover:decoration-2 hover:underline-offset-8">
            {hotspot.city}
          </a>
        </h1>
        <p className="semi-condensed mt-2 text-xl font-medium text-dim">{hotspot.spot}</p>
        </div>

        <div className="mt-4 flex flex-wrap items-baseline gap-x-3 md:mt-5">
          <span className={`condensed text-4xl font-bold sm:text-5xl ${best.tier === 'golden' ? 'text-gold' : 'text-ink'}`}>
            {formatClock(clock)}
          </span>
          <span className="text-sm text-dim">
            {weekday(now, hotspot.timeZone)}, {getUtcOffsetLabel(now, hotspot.timeZone)}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <StatusMark scored={best} />
          {best.plan.distanceKm !== null && (
            <span className="text-dim">{t.best.kmAway(num(best.plan.distanceKm))}</span>
          )}
        </div>

        <p className="mt-3 max-w-prose text-ink">{arrivalSentence(best, t, dur)}</p>

        <WhyRecommended best={best} />

        <div className="mt-4 flex flex-wrap items-center gap-3 md:mt-5">
          <code className="font-sans text-lg font-semibold text-ink select-all">{formatCoords(hotspot)}</code>
          <CopyCoordsButton hotspot={hotspot} tone="primary" fullWidthMobile onCopied={handleCopied} />
        </div>

        {showCopyHint && (
          <p className={`mt-2 text-xs font-medium ${best.plan.waitSeconds > 0 ? 'text-gold' : 'text-peak'}`}>
            {best.plan.waitSeconds > 0
              ? t.livePulse.copyWaitHint(dur(best.plan.waitSeconds))
              : t.livePulse.copyReadyHint}
          </p>
        )}

        {onVoteTag && (
          <div className="mt-3">
            <SpotTagBar spotId={hotspot.id} entries={tags?.[hotspot.id]} onVote={onVoteTag} />
          </div>
        )}
      </div>
    </section>
  );
}
