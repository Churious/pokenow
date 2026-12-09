/**
 * Standalone information pages.
 *
 * These are the crawlable, human-readable pages that sit behind the tabs:
 * the hotspot directory, the guide index and articles, methodology, about,
 * contact and the honest 404. They share the app's dark, restrained look and
 * never invent activity data, operator biographies or contact details.
 */

import { useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, Search } from 'lucide-react';
import type { Region, ScoredHotspot } from '../types';
import type { FeedState } from '../hooks/useGoEvents';
import { getHotspotContent } from '../data/hotspotContent';
import { GUIDES, getGuide } from '../data/guides';
import { formatClock, getUtcOffsetLabel } from '../lib/time';
import { useI18n, type Locale } from '../i18n';
import {
  aboutHref,
  contactHref,
  eventsHref,
  guideHref,
  guidesHref,
  homeHref,
  hotspotsHref,
  methodologyHref,
  spotHref,
  timelineHref,
} from '../lib/routes';
import { CONFIG, REPORTS_ENABLED } from '../config';
import {
  communityReportsTransparency,
  cooldownTransparency,
  eventsTransparency,
  rankingTransparency,
} from '../lib/transparency';
import { TransparencyNotice } from './TransparencyNotice';
import { ReportLink } from './ReportDialog';
import { FavoriteButton } from './FavoriteButton';
import { StatusMark } from './StatusBadge';

const REGIONS: readonly Region[] = ['Asia-Pacific', 'Europe & Middle East', 'Americas'];

const pageTitle = 'condensed text-4xl leading-[0.95] font-black text-ink sm:text-5xl';
const sectionTitle = 'semi-condensed text-lg font-bold text-ink';
const prose = 'max-w-prose text-sm leading-relaxed text-dim';

function Breadcrumb({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} className="inline-flex h-10 items-center gap-1.5 text-sm text-dim hover:text-ink">
      <ArrowLeft className="size-4" aria-hidden />
      {label}
    </a>
  );
}

function verifiedDate(value: string, locale: Locale): string {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    ...(/^\d{4}-\d{2}-\d{2}$/.test(value) ? { timeZone: 'UTC' } : {}),
  }).format(date);
}

function Sources({ sources }: { sources: readonly { label: string; url: string }[] }) {
  const { t } = useI18n();
  if (sources.length === 0) return null;
  return (
    <section aria-labelledby="sources-title" className="mt-6 border-t border-rule pt-4">
      <h2 id="sources-title" className="text-sm font-semibold text-ink">
        {t.pages.sourcesTitle}
      </h2>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {sources.map((source) => (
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
  );
}

/* ------------------------------------------------------------------ */
/* Hotspot directory                                                   */
/* ------------------------------------------------------------------ */

interface DirectoryProps {
  ranked: ScoredHotspot[];
  now: Date;
  favorites: ReadonlySet<string>;
  onToggleFavorite: (id: string) => void;
}

/**
 * Searchable directory of every hotspot. The row shows the same facts the
 * ranking uses (local clock, status) plus a short excerpt of the verified
 * editorial overview, so the list is useful without opening every page.
 */
export function HotspotsDirectoryPage({ ranked, now, favorites, onToggleFavorite }: DirectoryProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<'All' | Region>('All');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ranked.filter(({ hotspot }) => {
      if (region !== 'All' && hotspot.region !== region) return false;
      if (!needle) return true;
      const haystack = `${hotspot.city} ${hotspot.spot} ${hotspot.countryCode} ${hotspot.timeZone}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [ranked, query, region]);

  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label={t.pages.homeLink} />
      <header className="mt-4">
        <h1 className={pageTitle}>{t.pages.hotspotsTitle}</h1>
        <p className="mt-3 max-w-prose text-sm text-dim">{t.pages.hotspotsIntro}</p>
      </header>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block sm:max-w-xs">
          <span className="sr-only">{t.pages.searchPlaceholder}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.pages.searchPlaceholder}
            className="h-11 w-full rounded-md bg-deck pr-3 pl-9 text-ink ring-1 ring-rule placeholder:text-faint focus:ring-dim focus:outline-none"
          />
        </label>
        <div role="group" aria-label={t.list.regionFilter} className="flex flex-wrap gap-2">
          {(['All', ...REGIONS] as const).map((value) => {
            const on = region === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                onClick={() => setRegion(value)}
                className={`h-9 rounded-full px-3 text-sm whitespace-nowrap ${
                  on ? 'bg-ink font-semibold text-night' : 'text-dim ring-1 ring-rule hover:text-ink'
                }`}
              >
                {value === 'All' ? t.list.all : t.list.regions[value]}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-3 text-xs text-faint">
        {filtered.length} / {ranked.length} · {now.toISOString().slice(11, 16)} {t.nav.utc}
      </p>

      <ul className="mt-4 divide-y divide-rule border-y border-rule">
        {filtered.map((scored) => {
          const { hotspot } = scored;
          const editorial = getHotspotContent(hotspot.id);
          const excerpt = editorial?.overview
            ? `${editorial.overview.slice(0, 220)}${editorial.overview.length > 220 ? '…' : ''}`
            : null;
          return (
            <li key={hotspot.id} className="py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="condensed text-2xl leading-tight font-extrabold text-ink">
                    <a href={spotHref(hotspot.id)} className="hover:underline hover:underline-offset-4">
                      {hotspot.city}
                    </a>
                  </h2>
                  <p className="text-sm text-dim">{hotspot.spot}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`condensed text-2xl font-bold ${scored.status === 'raid-hour' ? 'text-gold' : 'text-ink'}`}>
                    {formatClock(scored.clock)}
                  </p>
                  <p className="text-xs text-dim">{getUtcOffsetLabel(now, hotspot.timeZone)}</p>
                </div>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <StatusMark scored={scored} />
                <span className="text-faint">{hotspot.region}</span>
                <span className="text-faint">{hotspot.timeZone}</span>
              </div>

              {excerpt && <p className="mt-2 max-w-prose text-sm leading-relaxed text-dim">{excerpt}</p>}

              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <a href={spotHref(hotspot.id)} className="font-medium text-ink underline underline-offset-4 hover:text-gold">
                  {t.list.details(hotspot.city)}
                </a>
                <FavoriteButton
                  hotspotId={hotspot.id}
                  pinned={favorites.has(hotspot.id)}
                  onToggle={onToggleFavorite}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {filtered.length === 0 && (
        <p className="mt-6 text-sm text-ink">{t.pages.noSpotsMatch}</p>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Guides                                                              */
/* ------------------------------------------------------------------ */

/** Guide index, or one full article when a valid slug is passed. */
export function GuidesPage({ slug }: { slug?: string }) {
  const { t, locale } = useI18n();
  if (slug) {
    const guide = getGuide(slug);
    if (!guide) {
      return (
        <article className="py-6">
          <Breadcrumb href={guidesHref} label={t.nav.guides} />
          <h1 className={`${pageTitle} mt-4`}>{t.pages.guideNotFound}</h1>
          <p className={`${prose} mt-3`}>{t.pages.notFoundBody(`“${slug}”`)}</p>
          <a href={guidesHref} className="mt-4 inline-block font-medium text-ink underline underline-offset-4">
            {t.pages.backToGuides}
          </a>
        </article>
      );
    }
    return <GuideArticleView slug={guide.slug} />;
  }

  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label={t.pages.homeLink} />
      <header className="mt-4">
        <h1 className={pageTitle}>{t.pages.guidesTitle}</h1>
        <p className="mt-3 max-w-prose text-sm text-dim">{t.pages.guidesIntro}</p>
        {locale !== 'en' && <p className="mt-1 text-xs text-faint">{t.spotGuide.englishContentNote}</p>}
      </header>

      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {GUIDES.map((guide) => (
          <li key={guide.slug} className="py-4">
            <h2 className="condensed text-2xl leading-tight font-extrabold text-ink">
              <a href={guideHref(guide.slug)} className="hover:underline hover:underline-offset-4">
                {guide.title}
              </a>
            </h2>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-dim">{guide.summary}</p>
            <p className="mt-2 text-xs text-faint">
              {t.pages.minRead(guide.readingMinutes)} · {t.spotGuide.lastVerified(verifiedDate(guide.lastVerified, locale))}
            </p>
          </li>
        ))}
      </ul>
    </article>
  );
}

function GuideArticleView({ slug }: { slug: string }) {
  const { t, locale } = useI18n();
  const guide = getGuide(slug);
  if (!guide) return null;
  const related = GUIDES.filter((entry) => entry.slug !== guide.slug).slice(0, 3);

  return (
    <article className="py-6">
      <Breadcrumb href={guidesHref} label={t.nav.guides} />
      <header className="mt-4">
        <h1 className={pageTitle}>{guide.title}</h1>
        <p className="mt-3 max-w-prose text-base leading-relaxed text-dim">{guide.summary}</p>
        <p className="mt-2 text-xs text-faint">
          {t.pages.minRead(guide.readingMinutes)} · {t.spotGuide.lastVerified(verifiedDate(guide.lastVerified, locale))}
        </p>
        {locale !== 'en' && <p className="mt-1 text-xs text-faint">{t.spotGuide.englishContentNote}</p>}
      </header>

      <div className="mt-8 space-y-8">
        {guide.sections.map((section, index) => {
          const headingId = `guide-section-${index}`;
          return (
            <section key={section.heading} aria-labelledby={headingId}>
              <h2 id={headingId} className="semi-condensed text-xl font-bold text-ink">
                {section.heading}
              </h2>
              <div className="mt-2 space-y-3">
                {section.paragraphs.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex} className={prose}>
                    {paragraph}
                  </p>
                ))}
              </div>
              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-3 max-w-prose list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-dim">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <Sources sources={guide.sources} />

      <section aria-labelledby="related-guides-title" className="mt-8 border-t border-rule pt-4">
        <h2 id="related-guides-title" className="text-sm font-semibold text-ink">
          {t.pages.relatedGuides}
        </h2>
        <ul className="mt-2 space-y-1.5 text-sm">
          {related.map((entry) => (
            <li key={entry.slug}>
              <a href={guideHref(entry.slug)} className="text-dim underline underline-offset-4 hover:text-ink">
                {entry.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Methodology                                                         */
/* ------------------------------------------------------------------ */

const TIE_BREAK_KEYS = [
  'scheduledEvent',
  'tier',
  'soonestWindow',
  'shorterWait',
  'closerDistance',
  'alphabeticalId',
] as const;

export function MethodologyPage({ feedStatus }: { feedStatus?: FeedState }) {
  const { t, locale } = useI18n();
  const rankingStatus: NonNullable<ScoredHotspot['scheduleStatus']> =
    feedStatus?.status === 'ready' ? (feedStatus.events.length > 0 ? 'feed' : 'feed-empty') : 'fallback-weekly';
  const cards = [
    rankingTransparency(rankingStatus),
    eventsTransparency(feedStatus ?? { status: 'loading' }),
    cooldownTransparency(),
    communityReportsTransparency(REPORTS_ENABLED),
  ];

  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label={t.pages.homeLink} />
      <header className="mt-4">
        <h1 className={pageTitle}>{t.pages.methodologyTitle}</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">{t.pages.methodologyIntro}</p>
        {locale !== 'en' && <p className="mt-1 text-xs text-faint">{t.spotGuide.englishContentNote}</p>}
      </header>

      <section aria-labelledby="tiers-title" className="mt-8">
        <h2 id="tiers-title" className={sectionTitle}>
          1. Ranking tiers
        </h2>
        <div className="mt-2 space-y-3">
          <p className={prose}>
            Each hotspot is classified by its own IANA time zone. <span className="font-semibold text-gold">Golden</span>{' '}
            is 18:00–19:00 local, the hour that usually hosts Raid Hour and Spotlight Hour.{' '}
            <span className="font-semibold text-peak">Peak</span> is 11:00–20:00 local outside that hour. Everything
            else is <span className="font-semibold text-ink">Upcoming</span>.
          </p>
          <p className={prose}>
            A verified scheduled event from the feed — Raid Hour, Spotlight Hour, Raid Day or Community Day — replaces
            the generic estimate for that local date, and its real start and end times are used. A plain 18:00–19:00
            window with no scheduled event is labelled as an estimate, never as a Raid Hour.
          </p>
        </div>
      </section>

      <section aria-labelledby="feed-title" className="mt-8">
        <h2 id="feed-title" className={sectionTitle}>
          2. Event feed and weekly fallback
        </h2>
        <div className="mt-2 space-y-3">
          <p className={prose}>
            Event data comes from ScrapedDuck, an open JSON mirror of the Leek Duck community calendar. It is
            unofficial and cached in the browser for 30 minutes. Local wall-clock times (no trailing Z) run at that
            time in every zone in turn; UTC times (with Z) are one global instant.
          </p>
          <p className={prose}>
            If the feed has loaded and lists no hourly event on a date, PokeNow does not invent one. If the feed is
            unavailable, it falls back to the regular weekly rule: Raid Hour on Wednesday and Spotlight Hour on
            Thursday, 18:00–19:00 local. That fallback can be wrong on a skipped or moved week, and the interface says
            so.
          </p>
        </div>
      </section>

      <section aria-labelledby="ties-title" className="mt-8">
        <h2 id="ties-title" className={sectionTitle}>
          3. Tie-breaking order
        </h2>
        <p className={prose}>
          Ties are resolved in this fixed order, from most to least important. The last rule is arbitrary on purpose:
          it guarantees stable output for identical inputs.
        </p>
        <ol className="mt-3 max-w-prose list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-dim">
          {TIE_BREAK_KEYS.map((key) => (
            <li key={key}>{t.why.tieReasons[key]}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="limits-title" className="mt-8">
        <h2 id="limits-title" className={sectionTitle}>
          4. What PokeNow does not measure
        </h2>
        <div className="mt-2 space-y-3">
          <p className={prose}>
            PokeNow does not measure live player counts, raid lobby sizes, spawn activity, or Gym and PokéStop
            locations. It has no access to the game’s servers. Every “best spot” is a planning suggestion from local
            time, the community schedule and — if you set it — your cooldown state.
          </p>
          <p className={prose}>
            A feed-confirmed event is a schedule fact, not proof that players are there right now. If a spot is quiet
            when you arrive, check Campfire and the official announcements.
          </p>
        </div>
      </section>

      <section aria-labelledby="cooldown-limits-title" className="mt-8">
        <h2 id="cooldown-limits-title" className={sectionTitle}>
          5. Cooldown reference limits
        </h2>
        <p className={prose}>
          The distance cooldown table is an unofficial community compilation. The game operator has never published
          one, sources disagree by several minutes in the mid-range, and it is not real-world travel time. It is not a
          guarantee of account safety or Terms of Service compliance. Play legitimately — locally where you can, with
          official Remote Raid Passes or Campfire — and follow the Pokémon GO Terms of Service.
        </p>
      </section>

      <section aria-labelledby="corrections-title" className="mt-8">
        <h2 id="corrections-title" className={sectionTitle}>
          6. Corrections
        </h2>
        <p className={prose}>
          Spotted an outdated place, a time-zone mistake or a schedule problem? Use the{' '}
          <a href={contactHref} className="font-medium text-ink underline underline-offset-4">
            contact page
          </a>{' '}
          or open an issue at{' '}
          <a
            href={`${CONFIG.githubUrl}/issues/new/choose`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline underline-offset-4"
          >
            GitHub Issues
          </a>
          . Reports are reviewed by a maintainer; nothing is changed automatically.
        </p>
      </section>

      <section aria-labelledby="transparency-title" className="mt-10">
        <h2 id="transparency-title" className={sectionTitle}>
          {t.pages.dataMethodCardsTitle}
        </h2>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          {cards.map((info) => (
            <TransparencyNotice key={info.id} info={info} compact />
          ))}
        </div>
      </section>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */

export function AboutPage() {
  const { t, locale } = useI18n();
  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label={t.pages.homeLink} />
      <header className="mt-4">
        <h1 className={pageTitle}>{t.pages.aboutTitle}</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">{t.pages.aboutIntro}</p>
        {locale !== 'en' && <p className="mt-1 text-xs text-faint">{t.spotGuide.englishContentNote}</p>}
      </header>

      <section aria-labelledby="independent-title" className="mt-8">
        <h2 id="independent-title" className={sectionTitle}>
          Independent and unofficial
        </h2>
        <p className={`${prose} mt-2`}>
          PokeNow is a fan-made project. It is not affiliated with, endorsed by or operated by Scopely, Nintendo, The
          Pokémon Company or Niantic. Pokémon GO and all related names are trademarks of their respective owners. The
          site does not provide or endorse location-changing tools, modified clients, account trading or any other
          practice that violates the game’s Terms of Service.
        </p>
      </section>

      <section aria-labelledby="license-title" className="mt-8">
        <h2 id="license-title" className={sectionTitle}>
          Source-available, not open source
        </h2>
        <p className={`${prose} mt-2`}>
          The source is published under the PolyForm Noncommercial 1.0.0 licence. That makes it source-available: you
          may read it and use it for noncommercial purposes under the licence terms, but it is not an open-source
          licence. The repository’s{' '}
          <a
            href={`${CONFIG.githubUrl}/blob/main/LICENSE`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline underline-offset-4"
          >
            LICENSE file
          </a>{' '}
          is the authoritative text. Outside pull requests are not accepted; feedback arrives as issues.
        </p>
      </section>

      <section aria-labelledby="data-title" className="mt-8">
        <h2 id="data-title" className={sectionTitle}>
          What the data is
        </h2>
        <div className={`${prose} mt-2 space-y-3`}>
          <p>
            Hotspots are public places and landmarks suggested by the community and reviewed by a maintainer. They are
            reference points, not claims about Gym density, spawn rates or crowd levels. The event schedule comes from
            an unofficial community mirror; official announcements always take precedence.
          </p>
          <p>
            Nothing is sent to a PokeNow server. Pins, the selected language, the cooldown origin and the cached event
            feed stay in your browser’s localStorage. See the{' '}
            <a href="./privacy.html" className="font-medium text-ink underline underline-offset-4">
              privacy policy
            </a>
            .
          </p>
        </div>
      </section>

      <section aria-labelledby="feedback-title" className="mt-8">
        <h2 id="feedback-title" className={sectionTitle}>
          Feedback and corrections
        </h2>
        <p className={`${prose} mt-2`}>
          Corrections and suggestions go through{' '}
          <a href={contactHref} className="font-medium text-ink underline underline-offset-4">
            the contact page
          </a>{' '}
          or the public issue tracker at{' '}
          <a
            href={`${CONFIG.githubUrl}/issues/new/choose`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline underline-offset-4"
          >
            GitHub Issues
          </a>
          . A maintainer reviews every report before anything is changed.
        </p>
      </section>

      <section aria-labelledby="more-title" className="mt-8 border-t border-rule pt-4">
        <h2 id="more-title" className="text-sm font-semibold text-ink">
          {t.why.footerExplore}
        </h2>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          <li>
            <a href={hotspotsHref} className="text-dim underline underline-offset-4 hover:text-ink">
              {t.pages.hotspotsTitle}
            </a>
          </li>
          <li>
            <a href={guidesHref} className="text-dim underline underline-offset-4 hover:text-ink">
              {t.nav.guides}
            </a>
          </li>
          <li>
            <a href={methodologyHref} className="text-dim underline underline-offset-4 hover:text-ink">
              {t.nav.methodology}
            </a>
          </li>
          <li>
            <a href={eventsHref} className="text-dim underline underline-offset-4 hover:text-ink">
              {t.nav.events}
            </a>
          </li>
          <li>
            <a href={timelineHref} className="text-dim underline underline-offset-4 hover:text-ink">
              {t.nav.timeline}
            </a>
          </li>
        </ul>
      </section>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */

export function ContactPage() {
  const { t, locale } = useI18n();
  const issuesUrl = `${CONFIG.githubUrl}/issues/new/choose`;
  const linkClass = 'font-medium text-ink underline underline-offset-4 hover:text-gold';

  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label={t.pages.homeLink} />
      <header className="mt-4">
        <h1 className={pageTitle}>{t.pages.contactTitle}</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">{t.pages.contactIntro}</p>
        {locale !== 'en' && <p className="mt-1 text-xs text-faint">{t.spotGuide.englishContentNote}</p>}
      </header>

      <section aria-labelledby="report-title" className="mt-8">
        <h2 id="report-title" className={sectionTitle}>
          {t.pages.contactWhatTitle}
        </h2>
        <ul className="mt-2 max-w-prose list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-dim">
          <li>Hotspot coordinates that are wrong, outdated or point at a place the public cannot enter.</li>
          <li>Access, transit or opening-hours changes on a place guide.</li>
          <li>Event schedule problems: a missing, moved or skipped Raid Hour, Spotlight Hour or event window.</li>
          <li>Translation problems on any page or label.</li>
          <li>A public raid community that should be added to, or removed from, the directory.</li>
        </ul>
      </section>

      <section aria-labelledby="channels-title" className="mt-8">
        <h2 id="channels-title" className={sectionTitle}>
          {t.pages.contactWhereTitle}
        </h2>
        <ul className="mt-3 divide-y divide-rule border-y border-rule text-sm">
          <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div>
              <p className="font-semibold text-ink">{t.pages.contactPlaceError}</p>
              <p className="text-dim">{t.pages.contactPlaceErrorDesc}</p>
            </div>
            <ReportLink kind="spot-error" className={`${linkClass} shrink-0`}>
              {t.pages.contactReportPlace}
            </ReportLink>
          </li>
          <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div>
              <p className="font-semibold text-ink">{t.pages.contactTranslation}</p>
              <p className="text-dim">{t.pages.contactTranslationDesc}</p>
            </div>
            <ReportLink kind="translation" className={`${linkClass} shrink-0`}>
              {t.pages.contactReportTranslation}
            </ReportLink>
          </li>
          <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div>
              <p className="font-semibold text-ink">{t.pages.contactCommunity}</p>
              <p className="text-dim">{t.pages.contactCommunityDesc}</p>
            </div>
            <ReportLink kind="community" className={`${linkClass} shrink-0`}>
              {t.pages.contactSuggestCommunity}
            </ReportLink>
          </li>
          <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div>
              <p className="font-semibold text-ink">{t.pages.contactOther}</p>
              <p className="text-dim">{t.pages.contactOtherDesc}</p>
            </div>
            <a href={issuesUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} shrink-0`}>
              {t.spotGuide.githubIssue}
            </a>
          </li>
        </ul>
        <p className="mt-3 max-w-prose text-xs leading-relaxed text-faint">
          Reports are public. Do not include account credentials, personal data or anyone else’s private information.
          PokeNow cannot help with account bans, lost items or in-game support requests; those belong with the game’s
          official support channels.
        </p>
      </section>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Not found                                                           */
/* ------------------------------------------------------------------ */

/** Honest 404: keeps the requested path on screen and offers real routes out. */
export function NotFoundPage({ pathname }: { pathname: string }) {
  const { t } = useI18n();
  const safePath = pathname || '/';
  return (
    <article className="py-10">
      <p className="text-sm font-semibold text-hot">404</p>
      <h1 className={`${pageTitle} mt-2`}>{t.pages.notFoundTitle}</h1>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">{t.pages.notFoundBody(safePath)}</p>

      <nav aria-label={t.pages.notFoundTitle} className="mt-6">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {[
            { href: homeHref, label: t.pages.homeLink },
            { href: hotspotsHref, label: t.pages.hotspotsTitle },
            { href: eventsHref, label: t.nav.events },
            { href: timelineHref, label: t.nav.timeline },
            { href: guidesHref, label: t.nav.guides },
            { href: methodologyHref, label: t.nav.methodology },
            { href: aboutHref, label: t.nav.about },
            { href: contactHref, label: t.nav.contact },
          ].map((entry) => (
            <li key={entry.href}>
              <a href={entry.href} className="font-medium text-ink underline underline-offset-4 hover:text-gold">
                {entry.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </article>
  );
}
