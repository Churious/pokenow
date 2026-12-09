/**
 * PokeNow — main application shell.
 *
 * All static and interactive routes share this component:
 *  - Home (`/`): dial + best spot + recommendation rationale, cooldown panel, tabs, sidebar.
 *  - Spot page (`/<hotspot-id>`): editorial place guide, 24h window model, check-ins, map.
 *  - Standalone pages: `/hotspots`, `/events`, `/timeline`, `/communities`, `/guides`,
 *    `/guides/<slug>`, `/methodology`, `/about`, `/contact`, and honest 404.
 *
 * Ranking logic lives in `lib/scoring.ts`; hotspot data in `data/hotspots.ts` & `data/hotspotContent.ts`;
 * UI text in `i18n/locales/*`. This file wires route + state → components and enforces AdSense guards.
 */

import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarClock, ExternalLink, Map as MapIcon, Plus, Sparkles } from 'lucide-react';

import { HOTSPOTS } from './data/hotspots';
import { getHotspotContent } from './data/hotspotContent';
import { getGuide } from './data/guides';
import { allCommunities } from './data/communities';
import { rankHotspots } from './lib/scoring';
import { pinFirst } from './lib/favorites';
import {
  aboutHref,
  communitiesHref,
  contactHref,
  eventsHref,
  guidesHref,
  homeHref,
  hotspotsHref,
  methodologyHref,
  resolveRoute,
  timelineHref,
} from './lib/routes';
import { useNow } from './hooks/useNow';
import { useTravelState } from './hooks/useTravelState';
import { useFavorites } from './hooks/useFavorites';
import { useGoEvents } from './hooks/useGoEvents';
import { useSpotTags } from './hooks/useSpotTags';
import { calendarFrom, eventStatuses } from './lib/schedule';
import { pickTodaySpecialEvent } from './lib/specialEvent';
import { campfireHref } from './lib/platform';
import { MQ, useMediaQuery } from './hooks/useMediaQuery';
import { CONFIG } from './config';
import { useI18n } from './i18n';
import type { PageRoute, Region } from './types';

import { ToastProvider } from './components/Toast';
import { Logo } from './components/Logo';
import { LanguagePicker } from './components/LanguagePicker';
import { BestSpot } from './components/BestSpot';
import { RoutePlanner } from './components/RoutePlanner';
import { TabBar } from './components/TabBar';
import { ReportLink, ReportProvider } from './components/ReportDialog';
import { EventSchedule } from './components/EventSchedule';
import { TravelPanel } from './components/TravelPanel';
import { SpotRow } from './components/SpotRow';
import { LazyMap } from './components/LazyMap';
import { AdBanner } from './components/AdBanner';
import { StickyAnchorAd } from './components/StickyAnchorAd';
import { SupportNote } from './components/SupportNote';
import { InstallNote } from './components/InstallNote';
import { CooldownGuide } from './components/CooldownGuide';
import { HowItWorks } from './components/HowItWorks';
import { Footer } from './components/Footer';
import { CommunityList } from './components/CommunityList';

const SpotPage = lazy(() => import('./components/SpotPage').then((m) => ({ default: m.SpotPage })));
const GlobalTimeline = lazy(() => import('./components/GlobalTimeline').then((m) => ({ default: m.GlobalTimeline })));
const HotspotsDirectoryPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.HotspotsDirectoryPage })),
);
const GuidesPage = lazy(() => import('./components/InfoPages').then((m) => ({ default: m.GuidesPage })));
const MethodologyPage = lazy(() => import('./components/InfoPages').then((m) => ({ default: m.MethodologyPage })));
const AboutPage = lazy(() => import('./components/InfoPages').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./components/InfoPages').then((m) => ({ default: m.ContactPage })));
const NotFoundPage = lazy(() => import('./components/InfoPages').then((m) => ({ default: m.NotFoundPage })));

type RegionFilter = 'All' | Region;
const FILTERS: RegionFilter[] = ['All', 'Asia-Pacific', 'Europe & Middle East', 'Americas'];

const pad = (n: number) => String(n).padStart(2, '0');

const HOME_TABS = ['spots', 'route', 'events', 'communities', 'guide'] as const;
type HomeTab = (typeof HOME_TABS)[number];
const tabFromHash = (): HomeTab => {
  const h = window.location.hash.slice(1);
  return (HOME_TABS as readonly string[]).includes(h) ? (h as HomeTab) : 'spots';
};

function pageTitleFor(route: PageRoute, fallbackHome: string): string {
  switch (route.kind) {
    case 'home':
      return `PokeNow — ${fallbackHome}`;
    case 'spot':
      return `${route.spot.city}, ${route.spot.spot} — PokeNow`;
    case 'hotspots':
      return 'Global Pokémon GO Raid Hotspots Directory — PokeNow';
    case 'events':
      return 'Pokémon GO Event Schedule & Active Raid Bosses — PokeNow';
    case 'timeline':
      return 'Global Pokémon GO Raid & Event Timeline — PokeNow';
    case 'communities':
      return 'Pokémon GO Raid Communities & Campfire Guide — PokeNow';
    case 'guides': {
      const guide = route.slug ? getGuide(route.slug) : undefined;
      return guide ? `${guide.title} — PokeNow` : 'Pokémon GO Event & Time Zone Guides — PokeNow';
    }
    case 'methodology':
      return 'Ranking Methodology & Data Transparency — PokeNow';
    case 'about':
      return 'About PokeNow — Unofficial Fan-Made Raid & Event Utility';
    case 'contact':
      return 'Contact & Error Reports — PokeNow';
    case 'not-found':
      return 'Page Not Found (404) — PokeNow';
  }
}

/** Routes only: labels come from `t.nav` so the header follows the chosen language. */
const HEADER_NAV = [
  { key: 'hotspots', href: hotspotsHref },
  { key: 'events', href: eventsHref },
  { key: 'timeline', href: timelineHref },
  { key: 'guides', href: guidesHref },
  { key: 'methodology', href: methodologyHref },
  { key: 'about', href: aboutHref },
] as const;

export default function App() {
  const now = useNow();
  const { t } = useI18n();
  const [travel, setTravel] = useTravelState();
  const { favorites, toggle: toggleFavorite } = useFavorites();
  const [region, setRegion] = useState<RegionFilter>('All');
  const [route] = useState<PageRoute>(() => resolveRoute());
  const isLarge = useMediaQuery(MQ.lg);
  const [tab, setTab] = useState<HomeTab>(tabFromHash);
  const [showMapMobile, setShowMapMobile] = useState(() => window.location.hash === '#map');

  // Keep hash tabs working on Home for backwards-compatible shared links (#route, #events, #map).
  const selectTab = (next: HomeTab) => {
    setTab(next);
    history.replaceState(null, '', next === 'spots' ? location.pathname + location.search : `#${next}`);
  };
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#map') {
        setTab('spots');
        setShowMapMobile(true);
      } else {
        setTab(tabFromHash());
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Event feed: real Raid Hour / Spotlight Hour / Raid Day / Community Day windows.
  const feed = useGoEvents();
  const feedEvents = feed.status === 'ready' ? feed.events : null;
  const calendar = useMemo(() => (feedEvents ? (calendarFrom(feedEvents) ?? undefined) : undefined), [feedEvents]);
  const visitorZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, []);
  const todaySpecial = useMemo(
    () => (feedEvents ? pickTodaySpecialEvent(eventStatuses(feedEvents, now, visitorZone)) : null),
    [feedEvents, now, visitorZone],
  );
  const { tags, vote: voteTag } = useSpotTags();

  // Re-rank every tick; 19 spots is well below a millisecond.
  const ranked = useMemo(() => rankHotspots(HOTSPOTS, now, travel, calendar), [now, travel, calendar]);

  const visible = useMemo(
    () =>
      ranked
        .map((s, i) => ({ scored: s, rank: i + 1 }))
        .filter(({ scored }) => region === 'All' || scored.hotspot.region === region),
    [ranked, region],
  );

  // Pinned spots float to the top of the filtered list while preserving their real rank.
  const pinned = useMemo(() => new Set(favorites), [favorites]);
  const ordered = useMemo(
    () => pinFirst(visible, ({ scored }) => scored.hotspot.id, pinned),
    [visible, pinned],
  );

  const communityCount = useMemo(() => allCommunities().length, []);

  // Policy guard: never show ads on 404 screens or non-indexable low-documentation spot pages.
  const isSpotIndexable = route.kind === 'spot' ? (getHotspotContent(route.spot.id)?.indexable ?? false) : true;
  const isRouteAdEligible = route.kind !== 'not-found' && isSpotIndexable;

  // Desktop-only sticky 300×250 unit (only mounted on eligible content pages).
  const sidebarAd =
    isLarge && isRouteAdEligible ? (
      <div className="sticky top-6">
        <AdBanner slot={CONFIG.adsense.slots.sidebar} variant="sidebar" eligible={isRouteAdEligible} />
      </div>
    ) : null;

  useEffect(() => {
    document.title = pageTitleFor(route, t.best.now);
  }, [route, t]);

  const eventsHaveContent = feed.status === 'ready' && feed.events.length > 0;

  return (
    <ToastProvider>
      <ReportProvider>
        <header className="border-b border-rule">
          <nav
            aria-label="Primary"
            className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 lg:max-w-7xl lg:px-6"
          >
            <div className="flex min-w-0 items-center gap-6">
              <a href={homeHref} aria-label={t.nav.home} className="shrink-0">
                <Logo />
              </a>
              <ul className="hidden items-center gap-4 text-sm md:flex">
                {HEADER_NAV.map((item) => {
                  const active = route.kind === item.key;
                  return (
                    <li key={item.key}>
                      <a
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={
                          active
                            ? 'font-semibold text-ink underline decoration-gold decoration-2 underline-offset-8'
                            : 'text-dim hover:text-ink'
                        }
                      >
                        {t.nav[item.key]}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <p className="hidden text-sm text-dim sm:block">
                <span className="font-semibold text-ink">
                  {pad(now.getUTCHours())}:{pad(now.getUTCMinutes())}:{pad(now.getUTCSeconds())}
                </span>{' '}
                {t.nav.utc}
              </p>
              <LanguagePicker />
            </div>
          </nav>
        </header>

        <main className="mx-auto max-w-4xl px-4 lg:max-w-7xl lg:px-6">
          {/* Top banner is OFF by default in CONFIG.adsense.placements.top and blocked on non-eligible routes. */}
          <AdBanner
            slot={CONFIG.adsense.slots.top}
            variant="display"
            eligible={isRouteAdEligible && route.kind === 'home'}
            className="mt-4 mb-2"
          />

          <Suspense fallback={<div className="py-10 text-sm text-dim">Loading…</div>}>
          {route.kind === 'spot' && (
            <SpotPage
              spot={route.spot}
              ranked={ranked}
              now={now}
              sidebarAd={sidebarAd}
              favorites={pinned}
              onToggleFavorite={toggleFavorite}
              events={feedEvents}
              tags={tags}
              onVoteTag={voteTag}
              visitorZone={visitorZone}
              feed={feed}
            />
          )}

          {route.kind === 'hotspots' && (
            <HotspotsDirectoryPage
              ranked={ranked}
              now={now}
              favorites={pinned}
              onToggleFavorite={toggleFavorite}
            />
          )}

          {route.kind === 'events' && (
            <article className="py-6">
              <a href={homeHref} className="inline-flex h-10 items-center gap-1.5 text-sm text-dim hover:text-ink">
                <ArrowLeft className="size-4" aria-hidden />
                {t.city.back}
              </a>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
                <div>
                  <h1 className="condensed text-4xl font-black text-ink sm:text-5xl">{t.schedule.title}</h1>
                  <p className="mt-2 max-w-prose text-sm text-dim">{t.schedule.intro}</p>
                </div>
                <a
                  href={timelineHref}
                  className="inline-flex h-10 items-center gap-2 rounded-md px-3.5 text-sm font-semibold text-ink ring-1 ring-rule hover:ring-dim"
                >
                  <CalendarClock className="size-4 text-gold" aria-hidden />
                  Open global raid timeline
                </a>
              </div>
              <div className="mt-6">
                <EventSchedule now={now} feed={feed} hideHeader />
              </div>
              <AdBanner
                slot={CONFIG.adsense.slots.inFeed}
                variant="in-feed"
                layoutKey={CONFIG.adsense.inFeedLayoutKey}
                eligible={eventsHaveContent}
                className="mt-8"
              />
            </article>
          )}

          {route.kind === 'timeline' && (
            <article className="py-6">
              <a href={homeHref} className="inline-flex h-10 items-center gap-1.5 text-sm text-dim hover:text-ink">
                <ArrowLeft className="size-4" aria-hidden />
                {t.city.back}
              </a>
              <div className="mt-4">
                <GlobalTimeline
                  now={now}
                  events={feedEvents}
                  feedStatus={feed.status}
                  stale={feed.status === 'ready' ? feed.stale : false}
                  visitorZone={visitorZone}
                />
              </div>
              <div className="mt-6 flex flex-wrap gap-4 border-t border-rule pt-4 text-sm text-dim">
                <a href={eventsHref} className="underline underline-offset-4 hover:text-ink">
                  Full upcoming event schedule
                </a>
                <a href={methodologyHref} className="underline underline-offset-4 hover:text-ink">
                  How event schedules and local times are calculated
                </a>
              </div>
            </article>
          )}

          {route.kind === 'communities' && (
            <article className="py-6">
              <a href={homeHref} className="inline-flex h-10 items-center gap-1.5 text-sm text-dim hover:text-ink">
                <ArrowLeft className="size-4" aria-hidden />
                {t.city.back}
              </a>
              <header className="mt-4 border-b border-rule pb-4">
                <h1 className="condensed text-4xl font-black text-ink sm:text-5xl">{t.community.title}</h1>
                <p className="mt-2 max-w-prose text-sm text-dim">
                  Public, admin-submitted Pokémon GO raid groups plus official tools for finding local players safely.
                  PokeNow does not list spoofing, account-trading, or cheat-tool groups, and never invents placeholder
                  communities.
                </p>
              </header>
              <section className="mt-6 rounded-md border border-rule bg-deck/50 p-4">
                <h2 className="semi-condensed text-base font-bold text-ink">Finding verified local groups today</h2>
                <p className="mt-1 max-w-prose text-sm text-dim">
                  For live nearby raids and officially recognized Community Ambassador meetups, start with the official
                  Campfire companion app.
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-sm">
                  <a
                    href={campfireHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-ink underline underline-offset-4 hover:text-gold"
                  >
                    {t.city.openCampfire}
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                  <a
                    href="./guides/local-pokemon-go-communities"
                    className="text-dim underline underline-offset-4 hover:text-ink"
                  >
                    Read the local communities guide
                  </a>
                </div>
              </section>
              <div className="mt-6">
                <CommunityList hotspotId={null} showAll />
              </div>
              <AdBanner
                slot={CONFIG.adsense.slots.inFeed}
                variant="in-feed"
                layoutKey={CONFIG.adsense.inFeedLayoutKey}
                eligible={communityCount > 0}
                className="mt-8"
              />
            </article>
          )}

          {route.kind === 'guides' && <GuidesPage slug={route.slug} />}
          {route.kind === 'methodology' && <MethodologyPage feedStatus={feed} />}
          {route.kind === 'about' && <AboutPage />}
          {route.kind === 'contact' && <ContactPage />}
          {route.kind === 'not-found' && <NotFoundPage pathname={route.pathname} />}
          </Suspense>

          {route.kind === 'home' && (
            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
              {/* Main column */}
              <div className="min-w-0">
                {todaySpecial && (
                  <button
                    type="button"
                    onClick={() => selectTab('events')}
                    className="mt-2 inline-flex max-w-full items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-semibold text-gold hover:border-gold"
                  >
                    <Sparkles className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">
                      {todaySpecial.phase === 'live'
                        ? t.livePulse.liveNowBadge(
                            todaySpecial.kind === 'community-day'
                              ? t.schedule.kinds.communityDay
                              : todaySpecial.kind === 'raid-day'
                                ? t.schedule.kinds.raidDay
                                : todaySpecial.name,
                          )
                        : t.livePulse.todayBadge(
                            todaySpecial.kind === 'community-day'
                              ? t.schedule.kinds.communityDay
                              : todaySpecial.kind === 'raid-day'
                                ? t.schedule.kinds.raidDay
                                : todaySpecial.name,
                          )}
                    </span>
                  </button>
                )}
                <BestSpot ranked={ranked} now={now} travel={travel} tags={tags} onVoteTag={voteTag} />

                {/* On desktop the cooldown panel lives in the sidebar. */}
                <TravelPanel hotspots={HOTSPOTS} travel={travel} onChange={setTravel} now={now} className="lg:hidden" />

                <TabBar
                  label={t.tabs.label}
                  active={tab}
                  onChange={selectTab}
                  tabs={[
                    { key: 'spots', label: t.tabs.spots },
                    { key: 'route', label: t.tabs.route },
                    { key: 'events', label: t.tabs.events },
                    { key: 'communities', label: t.tabs.communities },
                    { key: 'guide', label: t.tabs.guide },
                  ]}
                />

                <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="pt-6">
                  {tab === 'spots' && (
                    <section aria-labelledby="all-spots-title">
                      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-rule pb-3">
                        <div className="min-w-0">
                          <h2 id="all-spots-title" className="semi-condensed text-lg font-bold text-ink">
                            {t.list.title}
                          </h2>
                          {favorites.length > 0 && <p className="mt-1 text-xs text-faint">{t.favorites.hint}</p>}
                        </div>
                        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-4 gap-y-2">
                          <div role="group" aria-label={t.list.regionFilter} className="flex max-w-full gap-2 overflow-x-auto p-px">
                            {FILTERS.map((f) => {
                              const on = region === f;
                              return (
                                <button
                                  key={f}
                                  type="button"
                                  aria-pressed={on}
                                  onClick={() => setRegion(f)}
                                  className={`h-9 shrink-0 rounded-full px-3 text-sm whitespace-nowrap ${
                                    on ? 'bg-ink font-semibold text-night' : 'text-dim ring-1 ring-rule hover:text-ink'
                                  }`}
                                >
                                  {f === 'All' ? t.list.all : t.list.regions[f]}
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            aria-pressed={showMapMobile}
                            onClick={() => setShowMapMobile((v) => !v)}
                            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm whitespace-nowrap lg:hidden ${
                              showMapMobile ? 'bg-ink font-semibold text-night' : 'text-dim ring-1 ring-rule hover:text-ink'
                            }`}
                          >
                            <MapIcon className="size-3.5" aria-hidden />
                            {t.map.title}
                          </button>
                          <ReportLink
                            kind="hotspot"
                            className="inline-flex h-9 items-center gap-1.5 text-sm font-medium whitespace-nowrap text-dim underline underline-offset-4 hover:text-ink"
                          >
                            <Plus className="size-4" aria-hidden />
                            {t.list.suggest}
                          </ReportLink>
                        </div>
                      </div>

                      {showMapMobile && !isLarge && (
                        <div className="mt-4">
                          <LazyMap spots={ranked} bestId={ranked[0]?.hotspot.id} heightClass="h-80 md:h-96" />
                        </div>
                      )}

                      <ul className="md:grid md:grid-cols-2 md:gap-x-10 xl:grid-cols-[1.25rem_minmax(8rem,1fr)_auto_minmax(11rem,1.2fr)_auto] xl:gap-x-5">
                        {ordered.slice(0, 4).map(({ scored, rank }) => (
                          <SpotRow
                            key={scored.hotspot.id}
                            scored={scored}
                            rank={rank}
                            now={now}
                            pinned={pinned.has(scored.hotspot.id)}
                            onToggleFavorite={toggleFavorite}
                            tagEntries={tags[scored.hotspot.id]}
                            onVoteTag={voteTag}
                          />
                        ))}
                      </ul>

                      <AdBanner
                        slot={CONFIG.adsense.slots.inFeed}
                        variant="in-feed"
                        layoutKey={CONFIG.adsense.inFeedLayoutKey}
                        eligible={ordered.length >= 4}
                        className="my-6"
                      />

                      {ordered.length > 4 && (
                        <ul className="md:grid md:grid-cols-2 md:gap-x-10 xl:grid-cols-[1.25rem_minmax(8rem,1fr)_auto_minmax(11rem,1.2fr)_auto] xl:gap-x-5">
                          {ordered.slice(4).map(({ scored, rank }) => (
                            <SpotRow
                              key={scored.hotspot.id}
                              scored={scored}
                              rank={rank}
                              now={now}
                              pinned={pinned.has(scored.hotspot.id)}
                              onToggleFavorite={toggleFavorite}
                              tagEntries={tags[scored.hotspot.id]}
                              onVoteTag={voteTag}
                            />
                          ))}
                        </ul>
                      )}

                      <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-rule pt-4 text-sm text-dim">
                        <a href={hotspotsHref} className="underline underline-offset-4 hover:text-ink">
                          Browse full hotspot guides
                        </a>
                        <a href={timelineHref} className="underline underline-offset-4 hover:text-ink">
                          Global raid timeline
                        </a>
                        <a href={guidesHref} className="underline underline-offset-4 hover:text-ink">
                          Practical guides
                        </a>
                        <a href={methodologyHref} className="underline underline-offset-4 hover:text-ink">
                          Methodology & data limits
                        </a>
                      </div>
                    </section>
                  )}

                  {tab === 'route' && (
                    <div className="space-y-10">
                      <RoutePlanner ranked={ranked} now={now} travel={travel} calendar={calendar} />
                      <AdBanner
                        slot={CONFIG.adsense.slots.inFeed}
                        variant="in-feed"
                        layoutKey={CONFIG.adsense.inFeedLayoutKey}
                        eligible={ranked.length > 0}
                      />
                      <CooldownGuide />
                    </div>
                  )}

                  {tab === 'events' && (
                    <div className="space-y-8">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-rule bg-deck/50 px-3.5 py-2.5 text-sm">
                        <span className="text-dim">Compare event start times across global time zones wave by wave.</span>
                        <a
                          href={timelineHref}
                          className="inline-flex items-center gap-1.5 font-semibold text-ink underline underline-offset-4 hover:text-gold"
                        >
                          <CalendarClock className="size-4 text-gold" aria-hidden />
                          Global timeline
                        </a>
                      </div>
                      <EventSchedule now={now} feed={feed} />
                      <AdBanner
                        slot={CONFIG.adsense.slots.inFeed}
                        variant="in-feed"
                        layoutKey={CONFIG.adsense.inFeedLayoutKey}
                        eligible={eventsHaveContent}
                        className="mt-8"
                      />
                    </div>
                  )}

                  {tab === 'communities' && (
                    <>
                      <CommunityList hotspotId={null} showAll />
                      <p className="mt-4 text-sm text-dim">
                        <a href={communitiesHref} className="underline underline-offset-4 hover:text-ink">
                          Open the standalone communities &amp; Campfire guide
                        </a>
                      </p>
                      <AdBanner
                        slot={CONFIG.adsense.slots.inFeed}
                        variant="in-feed"
                        layoutKey={CONFIG.adsense.inFeedLayoutKey}
                        eligible={communityCount > 0}
                        className="mt-8"
                      />
                    </>
                  )}

                  {tab === 'guide' && (
                    <div className="space-y-8">
                      <div className="lg:grid lg:grid-cols-2 lg:gap-10">
                        <HowItWorks />
                        <div className="mt-8 lg:mt-0 lg:pt-2">
                          <CooldownGuide />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-rule pt-4 text-sm text-dim">
                        <a href={guidesHref} className="font-medium text-ink underline underline-offset-4 hover:text-gold">
                          Read all 5 practical guides
                        </a>
                        <a href={methodologyHref} className="underline underline-offset-4 hover:text-ink">
                          Full methodology
                        </a>
                        <a href={contactHref} className="underline underline-offset-4 hover:text-ink">
                          Contact &amp; error reports
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Desktop sidebar */}
              {isLarge && (
                <aside className="flex flex-col gap-8 pt-6">
                  <TravelPanel
                    hotspots={HOTSPOTS}
                    travel={travel}
                    onChange={setTravel}
                    now={now}
                    className="border-t-0 pt-0"
                  />
                  <section aria-labelledby="side-map-title">
                    <h2 id="side-map-title" className="semi-condensed text-lg font-bold text-ink">
                      {t.map.title}
                    </h2>
                    <p className="mt-1 text-sm text-dim">{t.map.intro}</p>
                    <div className="mt-3">
                      <LazyMap spots={ranked} bestId={ranked[0]?.hotspot.id} heightClass="h-64" />
                    </div>
                  </section>
                  <CommunityList
                    hotspotId={null}
                    compact
                    maxItems={3}
                    onViewAll={() => selectTab('communities')}
                  />
                  {sidebarAd}
                </aside>
              )}
            </div>
          )}

          <SupportNote />
          <Footer />
        </main>

        <StickyAnchorAd eligible={isRouteAdEligible} />
        <InstallNote />
      </ReportProvider>
    </ToastProvider>
  );
}
