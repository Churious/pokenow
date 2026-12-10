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
import { useLocalizedGuides, useLocalizedHotspotContent } from '../data/localizedContent';
import { formatClock, getUtcOffsetLabel } from '../lib/time';
import { rich, useI18n, type Locale } from '../i18n';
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
  const { t, locale } = useI18n();
  const { getContent } = useLocalizedHotspotContent(locale);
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
          const editorial = getContent(hotspot.id);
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
                <span className="text-faint">{t.list.regions[hotspot.region]}</span>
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
  const { guides, getBySlug, localized } = useLocalizedGuides(locale);
  if (slug) {
    const guide = getBySlug(slug);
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
        {!localized && <p className="mt-1 text-xs text-faint">{t.spotGuide.englishContentNote}</p>}
      </header>

      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {guides.map((guide) => (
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
  const { guides, getBySlug, localized } = useLocalizedGuides(locale);
  const guide = getBySlug(slug);
  if (!guide) return null;
  const related = guides.filter((entry) => entry.slug !== guide.slug).slice(0, 3);

  return (
    <article className="py-6">
      <Breadcrumb href={guidesHref} label={t.nav.guides} />
      <header className="mt-4">
        <h1 className={pageTitle}>{guide.title}</h1>
        <p className="mt-3 max-w-prose text-base leading-relaxed text-dim">{guide.summary}</p>
        <p className="mt-2 text-xs text-faint">
          {t.pages.minRead(guide.readingMinutes)} · {t.spotGuide.lastVerified(verifiedDate(guide.lastVerified, locale))}
        </p>
        {!localized && <p className="mt-1 text-xs text-faint">{t.spotGuide.englishContentNote}</p>}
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
  const { t } = useI18n();
  const m = t.pages.methodologyBody;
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
      </header>

      <section aria-labelledby="tiers-title" className="mt-8">
        <h2 id="tiers-title" className={sectionTitle}>
          {m.tiersHeading}
        </h2>
        <div className="mt-2 space-y-3">
          <p className={prose}>
            {rich(m.tiersP1, {
              golden: <span className="font-semibold text-gold">{t.status.goldenHour}</span>,
              peak: <span className="font-semibold text-peak">{t.status.peak}</span>,
              upcoming: <span className="font-semibold text-ink">{t.status.quiet}</span>,
            })}
          </p>
          <p className={prose}>{m.tiersP2}</p>
        </div>
      </section>

      <section aria-labelledby="feed-title" className="mt-8">
        <h2 id="feed-title" className={sectionTitle}>
          {m.feedHeading}
        </h2>
        <div className="mt-2 space-y-3">
          <p className={prose}>{m.feedP1}</p>
          <p className={prose}>{m.feedP2}</p>
        </div>
      </section>

      <section aria-labelledby="ties-title" className="mt-8">
        <h2 id="ties-title" className={sectionTitle}>
          {m.tiesHeading}
        </h2>
        <p className={prose}>{m.tiesIntro}</p>
        <ol className="mt-3 max-w-prose list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-dim">
          {TIE_BREAK_KEYS.map((key) => (
            <li key={key}>{t.why.tieReasons[key]}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="limits-title" className="mt-8">
        <h2 id="limits-title" className={sectionTitle}>
          {m.limitsHeading}
        </h2>
        <div className="mt-2 space-y-3">
          <p className={prose}>{m.limitsP1}</p>
          <p className={prose}>{m.limitsP2}</p>
        </div>
      </section>

      <section aria-labelledby="cooldown-limits-title" className="mt-8">
        <h2 id="cooldown-limits-title" className={sectionTitle}>
          {m.cooldownHeading}
        </h2>
        <p className={prose}>{m.cooldownP1}</p>
      </section>

      <section aria-labelledby="corrections-title" className="mt-8">
        <h2 id="corrections-title" className={sectionTitle}>
          {m.correctionsHeading}
        </h2>
        <p className={prose}>
          {rich(m.correctionsP1, {
            contact: (
              <a href={contactHref} className="font-medium text-ink underline underline-offset-4">
                {m.contactPageLink}
              </a>
            ),
            issues: (
              <a
                href={`${CONFIG.githubUrl}/issues/new/choose`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline underline-offset-4"
              >
                {m.githubIssuesLink}
              </a>
            ),
          })}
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
  const { t } = useI18n();
  const a = t.pages.aboutBody;
  const m = t.pages.methodologyBody;
  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label={t.pages.homeLink} />
      <header className="mt-4">
        <h1 className={pageTitle}>{t.pages.aboutTitle}</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">{t.pages.aboutIntro}</p>
      </header>

      <section aria-labelledby="independent-title" className="mt-8">
        <h2 id="independent-title" className={sectionTitle}>
          {a.independentHeading}
        </h2>
        <p className={`${prose} mt-2`}>{a.independentP1}</p>
      </section>

      <section aria-labelledby="license-title" className="mt-8">
        <h2 id="license-title" className={sectionTitle}>
          {a.licenseHeading}
        </h2>
        <p className={`${prose} mt-2`}>
          {rich(a.licenseP1, {
            license: (
              <a
                href={`${CONFIG.githubUrl}/blob/main/LICENSE`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline underline-offset-4"
              >
                {a.licenseFileLink}
              </a>
            ),
          })}
        </p>
      </section>

      <section aria-labelledby="data-title" className="mt-8">
        <h2 id="data-title" className={sectionTitle}>
          {a.dataHeading}
        </h2>
        <div className={`${prose} mt-2 space-y-3`}>
          <p>{a.dataP1}</p>
          <p>
            {rich(a.dataP2, {
              privacy: (
                <a href="./privacy.html" className="font-medium text-ink underline underline-offset-4">
                  {a.privacyPolicyLink}
                </a>
              ),
            })}
          </p>
        </div>
      </section>

      <section aria-labelledby="feedback-title" className="mt-8">
        <h2 id="feedback-title" className={sectionTitle}>
          {a.feedbackHeading}
        </h2>
        <p className={`${prose} mt-2`}>
          {rich(a.feedbackP1, {
            contact: (
              <a href={contactHref} className="font-medium text-ink underline underline-offset-4">
                {m.contactPageLink}
              </a>
            ),
            issues: (
              <a
                href={`${CONFIG.githubUrl}/issues/new/choose`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline underline-offset-4"
              >
                {m.githubIssuesLink}
              </a>
            ),
          })}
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
  const { t } = useI18n();
  const issuesUrl = `${CONFIG.githubUrl}/issues/new/choose`;
  const linkClass = 'font-medium text-ink underline underline-offset-4 hover:text-gold';

  return (
    <article className="py-6">
      <Breadcrumb href={homeHref} label={t.pages.homeLink} />
      <header className="mt-4">
        <h1 className={pageTitle}>{t.pages.contactTitle}</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-dim">{t.pages.contactIntro}</p>
      </header>

      <section aria-labelledby="report-title" className="mt-8">
        <h2 id="report-title" className={sectionTitle}>
          {t.pages.contactWhatTitle}
        </h2>
        <ul className="mt-2 max-w-prose list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-dim">
          {t.pages.contactBullets.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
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
        <p className="mt-3 max-w-prose text-xs leading-relaxed text-faint">{t.pages.contactPublicNotice}</p>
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
