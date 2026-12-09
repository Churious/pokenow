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

function verifiedDate(value: string): string {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    ...(/^\d{4}-\d{2}-\d{2}$/.test(value) ? { timeZone: 'UTC' } : {}),
  }).format(date);
}

function Sources({ sources }: { sources: readonly { label: string; url: string }[] }) {
  if (sources.length === 0) return null;
  return (
    <section aria-labelledby="sources-title" className="mt-6 border-t border-rule pt-4">
      <h2 id="sources-title" className="text-sm font-semibold text-ink">
        Sources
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
      <Breadcrumb href={homeHref} label="Home" />
      <header className="mt-4">
        <h1 className={pageTitle}>Pokémon GO hotspot directory</h1>
        <p className="mt-3 max-w-prose text-sm text-dim">
          Every reference point PokeNow tracks, with its local clock, current window and a short excerpt from its
          verified place guide. These are public places and landmarks, not Gym or PokéStop locations.
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block sm:max-w-xs">
          <span className="sr-only">Search hotspots</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="City, spot or time zone"
            className="h-11 w-full rounded-md bg-deck pr-3 pl-9 text-ink ring-1 ring-rule placeholder:text-faint focus:ring-dim focus:outline-none"
          />
        </label>
        <div role="group" aria-label="Filter by region" className="flex flex-wrap gap-2">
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
                {value}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-3 text-xs text-faint">
        {filtered.length} of {ranked.length} hotspots · times read at{' '}
        {now.toISOString().slice(11, 16)} UTC.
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
                  Open {hotspot.city} place guide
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
        <p className="mt-6 text-sm text-ink">
          No hotspot matches that search. Try a city name, a country code or an IANA time zone.
        </p>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Guides                                                              */
/* ------------------------------------------------------------------ */

/** Guide index, or one full article when a valid slug is passed. */
export function GuidesPage({ slug }: { slug?: string }) {
  if (slug) {
    const guide = getGuide(slug);
    if (!guide) {
      return (
        <article className="py-6">
          <Breadcrumb href={guidesHref} label="Guides" />
          <h1 className={`${pageTitle} mt-4`}>Guide not found</h1>
          <p className={`${prose} mt-3`}>
            There is no guide with the address “{slug}”. The index lists every published guide.
          </p>
          <a href={guidesHref} className="mt-4 inline-block font-medium text-ink underline underline-offset-4">
            Browse the guide index
          </a>
        </article>
      );
    }
    return <GuideArticleView slug={guide.slug} />;
  }

  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label="Home" />
      <header className="mt-4">
        <h1 className={pageTitle}>Guides</h1>
        <p className="mt-3 max-w-prose text-sm text-dim">
          Original, practical articles about event timing, time zones, the ranking and finding a local community.
          Each one is dated and lists its sources.
        </p>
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
              {guide.readingMinutes} min read · Last verified {verifiedDate(guide.lastVerified)}
            </p>
          </li>
        ))}
      </ul>
    </article>
  );
}

function GuideArticleView({ slug }: { slug: string }) {
  const guide = getGuide(slug);
  if (!guide) return null;
  const related = GUIDES.filter((entry) => entry.slug !== guide.slug).slice(0, 3);

  return (
    <article className="py-6">
      <Breadcrumb href={guidesHref} label="Guides" />
      <header className="mt-4">
        <h1 className={pageTitle}>{guide.title}</h1>
        <p className="mt-3 max-w-prose text-base leading-relaxed text-dim">{guide.summary}</p>
        <p className="mt-2 text-xs text-faint">
          {guide.readingMinutes} min read · Last verified {verifiedDate(guide.lastVerified)}
        </p>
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
          Related guides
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

const TIE_BREAK_ORDER = [
  'Scheduled event before a local-time estimate',
  'Better arrival tier',
  'Next window opens sooner',
  'Shorter cooldown wait (10-minute buckets)',
  'Closer to your last action',
  'Stable hotspot id (alphabetical)',
] as const;

export function MethodologyPage({ feedStatus }: { feedStatus?: FeedState }) {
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
      <Breadcrumb href={homeHref} label="Home" />
      <header className="mt-4">
        <h1 className={pageTitle}>Methodology</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">
          How a spot gets its rank, what the data actually is, and what PokeNow cannot tell you. Everything here is a
          planning model built from clock times and a community schedule; none of it is live player telemetry.
        </p>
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
          {TIE_BREAK_ORDER.map((rule) => (
            <li key={rule}>{rule}</li>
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
          Data and method cards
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
  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label="Home" />
      <header className="mt-4">
        <h1 className={pageTitle}>About PokeNow</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">
          PokeNow is a small, independent utility for figuring out where the local raid window is open right now. It
          shows each hotspot’s real local clock, the community event schedule, and a cooldown-aware ranking. It has no
          account system and no backend database.
        </p>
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
          Explore
        </h2>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          <li>
            <a href={hotspotsHref} className="text-dim underline underline-offset-4 hover:text-ink">
              Hotspot directory
            </a>
          </li>
          <li>
            <a href={guidesHref} className="text-dim underline underline-offset-4 hover:text-ink">
              Guides
            </a>
          </li>
          <li>
            <a href={methodologyHref} className="text-dim underline underline-offset-4 hover:text-ink">
              Methodology
            </a>
          </li>
          <li>
            <a href={eventsHref} className="text-dim underline underline-offset-4 hover:text-ink">
              Events
            </a>
          </li>
          <li>
            <a href={timelineHref} className="text-dim underline underline-offset-4 hover:text-ink">
              Timeline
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
  const issuesUrl = `${CONFIG.githubUrl}/issues/new/choose`;
  const linkClass = 'font-medium text-ink underline underline-offset-4 hover:text-gold';

  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label="Home" />
      <header className="mt-4">
        <h1 className={pageTitle}>Contact and corrections</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">
          PokeNow has no support inbox, no phone number and no account system. Reports go to a public, reviewed
          queue: either the in-site form (when configured) or the repository’s issue forms.
        </p>
      </header>

      <section aria-labelledby="report-title" className="mt-8">
        <h2 id="report-title" className={sectionTitle}>
          What you can report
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
          Where to send it
        </h2>
        <ul className="mt-3 divide-y divide-rule border-y border-rule text-sm">
          <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div>
              <p className="font-semibold text-ink">Place or coordinate error</p>
              <p className="text-dim">Report an outdated hotspot, access problem or wrong pin.</p>
            </div>
            <ReportLink kind="spot-error" className={`${linkClass} shrink-0`}>
              Report a place error
            </ReportLink>
          </li>
          <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div>
              <p className="font-semibold text-ink">Translation problem</p>
              <p className="text-dim">Point at the label and suggest a better wording.</p>
            </div>
            <ReportLink kind="translation" className={`${linkClass} shrink-0`}>
              Report a translation
            </ReportLink>
          </li>
          <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div>
              <p className="font-semibold text-ink">Community listing</p>
              <p className="text-dim">Add a public, active group or flag one that no longer works.</p>
            </div>
            <ReportLink kind="community" className={`${linkClass} shrink-0`}>
              Suggest a community
            </ReportLink>
          </li>
          <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div>
              <p className="font-semibold text-ink">Anything else</p>
              <p className="text-dim">Schedule issues, methodology questions or general feedback.</p>
            </div>
            <a href={issuesUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} shrink-0`}>
              GitHub Issues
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
  const safePath = pathname || '/';
  return (
    <article className="py-10">
      <p className="text-sm font-semibold text-hot">404</p>
      <h1 className={`${pageTitle} mt-2`}>This page was not found</h1>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">
        PokeNow could not find anything at <code className="break-all font-sans text-ink">{safePath}</code>. The
        address may be mistyped, or the page may have moved. Nothing was redirected.
      </p>

      <nav aria-label="Helpful pages" className="mt-6">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {[
            { href: homeHref, label: 'Home' },
            { href: hotspotsHref, label: 'Hotspot directory' },
            { href: eventsHref, label: 'Events' },
            { href: timelineHref, label: 'Timeline' },
            { href: guidesHref, label: 'Guides' },
            { href: methodologyHref, label: 'Methodology' },
            { href: aboutHref, label: 'About' },
            { href: contactHref, label: 'Contact' },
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
