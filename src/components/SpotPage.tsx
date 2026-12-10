import type { ReactNode } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import type { Hotspot, ScoredHotspot } from '../types';
import type { FeedState } from '../hooks/useGoEvents';
import type { SpotTagsMap, SpotVoteFn } from '../lib/tags';
import { formatClock, getUtcOffsetLabel } from '../lib/time';
import { formatCoords } from '../lib/geo';
import { nextGoldenWindowAt, type EventTiming } from '../lib/events';
import { homeHref, methodologyHref, spotHref } from '../lib/routes';
import { RAID_HOUR_WEEKDAY, SPOTLIGHT_WEEKDAY } from '../lib/scoring';
import { nextEventAt, type GoEvent } from '../lib/schedule';
import { useLocalizedHotspotContent } from '../data/localizedContent';
import { useI18n } from '../i18n';
import { CONFIG } from '../config';
import { campfireHref } from '../lib/platform';
import { AdBanner } from './AdBanner';
import { CopyCoordsButton } from './CopyCoordsButton';
import { FavoriteButton } from './FavoriteButton';
import { ShareSpotButton } from './ShareSpotButton';
import { StatusMark } from './StatusBadge';
import { LazyMap } from './LazyMap';
import { CommunityList } from './CommunityList';
import { HotspotWindowBar } from './HotspotWindowBar';
import { SpotTagBar } from './SpotTagBar';
import { ReportLink } from './ReportDialog';

/** The visitor's IANA zone, with a safe fallback for locked-down browsers. */
function visitorTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** A small titled bullet list, omitted entirely when the editorial profile has nothing to say. */
function NoteList({ title, items }: { title: string; items?: readonly string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <section>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <ul className="mt-1.5 max-w-prose list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-dim">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

/** Dedicated page for one hotspot: live clock, upcoming events, coordinates, map, place guide. */
export function SpotPage({
  spot,
  ranked,
  now,
  sidebarAd,
  favorites,
  onToggleFavorite,
  events: feedEvents,
  tags,
  onVoteTag,
  visitorZone,
  feed,
}: {
  spot: Hotspot;
  ranked: ScoredHotspot[];
  now: Date;
  /** Desktop-only sticky ad, rendered at the bottom of the sidebar. */
  sidebarAd?: ReactNode;
  favorites: ReadonlySet<string>;
  onToggleFavorite: (id: string) => void;
  /** Event feed, when loaded: real Raid Hour / Spotlight Hour dates. */
  events: readonly GoEvent[] | null;
  /** Anonymous community check-ins keyed by hotspot id. */
  tags?: SpotTagsMap;
  /** When passed, the page renders the community check-in block. */
  onVoteTag?: SpotVoteFn;
  /** Visitor zone for the “your time” conversion; defaults to the browser zone. */
  visitorZone?: string;
  /** Full feed state, used for method notes when the caller has it. */
  feed?: FeedState;
}) {
  const { t, dur, weekday, locale } = useI18n();
  const { getContent, getSpotNote, localized } = useLocalizedHotspotContent(locale);
  const scored = ranked.find((s) => s.hotspot.id === spot.id);
  if (!scored) return null;
  const { clock } = scored;

  const editorial = getContent(spot.id);
  const localizedNote = getSpotNote(spot.id, spot.note);
  const eventList = feed?.status === 'ready' ? feed.events : feedEvents;
  const zone = visitorZone ?? visitorTimeZone();

  const events: { label: string; timing: EventTiming; gold: boolean }[] = [
    // DST-exact countdowns: the instants come from the IANA zone, not a wall-clock snapshot.
    { label: t.city.nextGolden, timing: nextGoldenWindowAt(now, spot.timeZone, null), gold: false },
    // From the feed when it's loaded (skipped weeks, extra days); otherwise the weekly rule.
    {
      label: t.city.nextRaidHour,
      timing:
        (eventList && nextEventAt(eventList, 'raid-hour', spot.timeZone, now)) ||
        nextGoldenWindowAt(now, spot.timeZone, RAID_HOUR_WEEKDAY),
      gold: true,
    },
    {
      label: t.city.nextSpotlight,
      timing:
        (eventList && nextEventAt(eventList, 'spotlight', spot.timeZone, now)) ||
        nextGoldenWindowAt(now, spot.timeZone, SPOTLIGHT_WEEKDAY),
      gold: true,
    },
  ];

  const others = ranked.filter((s) => s.hotspot.id !== spot.id).slice(0, 5);
  const coords = `${spot.lat},${spot.lng}`;

  return (
    <article className="py-6 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_28rem]">
      <div className="min-w-0">
        <a href={homeHref} className="inline-flex h-10 items-center gap-1.5 text-sm text-dim hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden />
          {t.city.back}
        </a>

        <header className="mt-4">
          <h1 className="condensed text-6xl leading-[0.9] font-black text-ink sm:text-7xl">{spot.city}</h1>
          <p className="semi-condensed mt-2 text-xl font-medium text-dim">{spot.spot}</p>
          <p className="mt-3 max-w-prose text-sm text-dim">{t.city.seoIntro(spot.city, spot.spot)}</p>
        </header>

        <section className="mt-6 grid gap-6 md:grid-cols-2 lg:gap-10">
          <div>
            <p className="text-sm text-dim">{t.city.localTime}</p>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <span className={`condensed text-6xl font-bold ${scored.tier === 'golden' ? 'text-gold' : 'text-ink'}`}>
                {formatClock(clock)}
              </span>
              <span className="text-sm text-dim">
                {weekday(now, spot.timeZone)}, {getUtcOffsetLabel(now, spot.timeZone)}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <StatusMark scored={scored} />
            </div>
            {localizedNote && <p className="mt-3 text-sm text-dim">{localizedNote}</p>}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <code className="font-sans text-lg font-semibold text-ink select-all">{formatCoords(spot)}</code>
              <CopyCoordsButton hotspot={spot} tone="primary" />
              <ShareSpotButton hotspot={spot} clock={clock} now={now} />
              <FavoriteButton
                hotspotId={spot.id}
                pinned={favorites.has(spot.id)}
                onToggle={onToggleFavorite}
                withLabel
              />
            </div>
          </div>

          <dl className="divide-y divide-rule border-y border-rule">
            {events.map((e) => (
              <div key={e.label} className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-sm text-dim">{e.label}</dt>
                <dd
                  className={`condensed text-2xl font-bold whitespace-nowrap ${
                    e.timing.live ? 'text-gold' : e.gold ? 'text-ink' : 'text-ink'
                  }`}
                >
                  {e.timing.live ? t.city.liveNow : t.city.inDuration(dur(e.timing.secondsUntil))}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="window-title" className="mt-8 border-t border-rule pt-5">
          <h2 id="window-title" className="semi-condensed text-lg font-bold text-ink">
            {t.windowBar.sectionTitle}
          </h2>
          <div className="mt-3">
            <HotspotWindowBar hotspot={spot} now={now} events={eventList} visitorZone={zone} />
          </div>
        </section>

        {editorial && (
          <section aria-labelledby="editorial-title" className="mt-10 border-t border-rule pt-6">
            <h2 id="editorial-title" className="semi-condensed text-lg font-bold text-ink">
              {t.spotGuide.title}
            </h2>
            {!localized && <p className="mt-1 text-xs text-faint">{t.spotGuide.englishContentNote}</p>}
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">{editorial.overview}</p>

            {editorial.selectionReason && (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">
                <span className="font-semibold text-ink">{t.spotGuide.whySpot} </span>
                {editorial.selectionReason}
              </p>
            )}

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <NoteList title={t.spotGuide.gettingThere} items={editorial.transitNotes} />
              <NoteList title={t.spotGuide.access} items={editorial.accessNotes} />
              <NoteList title={t.spotGuide.playingHere} items={editorial.localPlayNotes} />
              <NoteList title={t.spotGuide.events} items={editorial.eventNotes} />
              <NoteList title={t.spotGuide.community} items={editorial.communityNotes} />
            </div>

            {editorial.nearbyComparison && (
              <p className="mt-5 max-w-prose text-sm leading-relaxed text-dim">
                <span className="font-semibold text-ink">{t.spotGuide.nearbyComparison} </span>
                {editorial.nearbyComparison}
              </p>
            )}

            {editorial.limitationsNote && (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-faint">{editorial.limitationsNote}</p>
            )}

            {editorial.sources.length > 0 && (
              <section aria-labelledby="editorial-sources-title" className="mt-5">
                <h3 id="editorial-sources-title" className="text-sm font-semibold text-ink">
                  {t.spotGuide.verifiedSources}
                </h3>
                <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                  {editorial.sources.map((source) => (
                    <li key={source.url}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-dim underline underline-offset-4 hover:text-ink"
                      >
                        {source.label}
                        <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className="mt-3 text-xs text-faint">
              {editorial.lastVerified
                ? t.spotGuide.lastVerified(editorial.lastVerified)
                : t.spotGuide.notDated}{' '}
              · {t.spotGuide.noGymData}
            </p>
          </section>
        )}

        {!sidebarAd && editorial?.indexable !== false && (
          <AdBanner
            slot={CONFIG.adsense.slots.inFeed}
            variant="in-feed"
            layoutKey={CONFIG.adsense.inFeedLayoutKey}
            className="mt-8"
          />
        )}

        <section aria-labelledby="activity-title" className="mt-10 border-t border-rule pt-6">
          <h2 id="activity-title" className="semi-condensed text-lg font-bold text-ink">
            {t.spotGuide.checkinsTitle}
          </h2>
          <p className="mt-1 max-w-prose text-sm text-dim">{t.spotGuide.checkinsDesc}</p>
          <div className="mt-3">
            {onVoteTag ? (
              <SpotTagBar
                spotId={spot.id}
                entries={tags?.[spot.id]}
                onVote={onVoteTag}
                showDetails
                nowMs={now.getTime()}
              />
            ) : (
              <p className="text-sm text-dim">{t.checkins.empty}</p>
            )}
          </div>
          <p className="mt-3 text-sm text-dim">
            {t.spotGuide.outOfDate}{' '}
            <ReportLink kind="spot-error" className="font-medium text-ink underline underline-offset-4 hover:text-gold">
              {t.spotGuide.reportSpotProblem}
            </ReportLink>{' '}
            {t.spotGuide.orOpen}{' '}
            <a
              href={`${CONFIG.githubUrl}/issues/new/choose`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink underline underline-offset-4 hover:text-gold"
            >
              {t.spotGuide.githubIssue}
            </a>
            .
          </p>
          <p className="mt-2 text-xs text-faint">
            <a href={methodologyHref} className="underline underline-offset-4 hover:text-ink">
              {t.spotGuide.howCheckinsWork}
            </a>
          </p>
        </section>

        <section aria-labelledby="others-title" className="mt-10">
          <h2 id="others-title" className="semi-condensed text-lg font-bold text-ink">
            {t.city.otherSpots}
          </h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {others.map((o) => (
              <li key={o.hotspot.id} className="flex items-center justify-between gap-3 py-3">
                <a href={spotHref(o.hotspot.id)} className="min-w-0 hover:underline hover:underline-offset-4">
                  <span className="condensed block truncate text-xl font-extrabold text-ink">{o.hotspot.city}</span>
                  <span className="block truncate text-sm text-dim">{o.hotspot.spot}</span>
                </a>
                <div className="shrink-0 text-right text-sm">
                  <StatusMark scored={o} />
                  <p className="condensed text-lg font-bold text-ink">{formatClock(o.clock)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <div className="mt-10">
          <CommunityList hotspotId={spot.id} />
        </div>
      </div>

      <aside className="flex flex-col gap-8 lg:pt-14">
        <section aria-labelledby="map-title" className="mt-10 lg:mt-0">
          <h2 id="map-title" className="semi-condensed text-lg font-bold text-ink">
            {t.city.mapTitle}
          </h2>
          <div className="mt-3">
            <LazyMap spots={ranked} focusId={spot.id} heightClass="h-72 md:h-96 lg:h-[28rem]" />
          </div>
          <p className="mt-2 text-xs text-faint">{t.city.mapNote}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${coords}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-ink underline underline-offset-4"
            >
              {t.city.openGoogle}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
            <a
              href={`https://www.openstreetmap.org/?mlat=${spot.lat}&mlon=${spot.lng}#map=17/${spot.lat}/${spot.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-ink underline underline-offset-4"
            >
              {t.city.openOsm}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
            {/* Official app: App Store on iOS, Google Play on Android, website elsewhere. Plain text, no branding. */}
            <a
              href={campfireHref()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-ink underline underline-offset-4"
            >
              {t.city.openCampfire}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </div>
        </section>
        {sidebarAd}
      </aside>
    </article>
  );
}
