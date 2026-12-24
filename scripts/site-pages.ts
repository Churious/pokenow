/**
 * Vite plugin: static pages for search engines, no-JS visitors and link previews.
 *
 * The build emits one real HTML file per route — home, the information pages,
 * every guide article and every hotspot — each with its own title, description,
 * canonical URL, Open Graph tags and truthful JSON-LD. The visible HTML inside
 * #root is the actual page content, styled for the dark theme; React replaces it
 * with the interactive version of the same page on load.
 *
 * Unknown URLs land on a real 404.html with `noindex` and no AdSense tags, so a
 * typo is never silently redirected or advertised against. `sitemap.xml` lists
 * only pages that are meant to be indexed.
 */

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { Hotspot, HotspotEditorialContent, GuideArticle } from '../src/types/index.ts';
import { HOTSPOTS } from '../src/data/hotspots.ts';
import { getHotspotContent } from '../src/data/hotspotContent.ts';
import { GUIDES } from '../src/data/guides.ts';
import { COMMUNITIES } from '../src/data/communities.ts';
import { FEED_URL, parseFeed, type GoEvent } from '../src/lib/schedule.ts';
import { eventsPageMeta, upcomingEventsHtml } from './event-schedule.ts';
import { KO_HOTSPOT_CONTENT, KO_SPOT_NOTES } from '../src/data/contentLocales/ko-hotspots.ts';
import { KO_GUIDES } from '../src/data/contentLocales/ko-guides.ts';

const REPO_URL = 'https://github.com/Churious/pokenow';
const OG_DIR = resolve(import.meta.dirname, '../public/og');

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const jsonLd = (value: unknown) => `<script type="application/ld+json">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`;

const DEFAULT_SITE = 'PokeNow';

/** Navigation shared by every static page. Relative, so `<base>` can move it. */
const NAV = [
  ['Home', './'],
  ['Hotspots', './hotspots'],
  ['Events', './events'],
  ['Timeline', './timeline'],
  ['Communities', './communities'],
  ['Guides', './guides'],
  ['Methodology', './methodology'],
  ['About', './about'],
  ['Contact', './contact'],
  ['Privacy', './privacy.html'],
] as const;

/** Dark-theme styling for the pre-hydration HTML. Scoped, so the app is unaffected. */
const STATIC_STYLE = `<style>
.pokenow-static{background:#0b1120;color:#d7deea;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.55;min-height:100vh}
.pokenow-static *{box-sizing:border-box}
.pokenow-static .wrap{max-width:56rem;margin:0 auto;padding:0 1rem 2.5rem}
.pokenow-static header.site{border-bottom:1px solid #263041}
.pokenow-static nav.site{display:flex;flex-wrap:wrap;gap:.35rem 1rem;max-width:56rem;margin:0 auto;padding:.85rem 1rem;font-size:.875rem}
.pokenow-static nav.site a{color:#aab6c8;text-decoration:none}
.pokenow-static nav.site a:first-child{color:#f4f7fb;font-weight:700}
.pokenow-static a{color:#e9eef8;text-underline-offset:3px}
.pokenow-static h1{font-size:2rem;line-height:1.1;margin:1.5rem 0 .5rem}
.pokenow-static h2{font-size:1.15rem;margin:1.75rem 0 .5rem;color:#f4f7fb}
.pokenow-static h3{font-size:1rem;margin:1.25rem 0 .35rem;color:#f4f7fb}
.pokenow-static p,.pokenow-static li{color:#aab6c8}
.pokenow-static ul,.pokenow-static ol{padding-left:1.25rem}
.pokenow-static .dim{color:#8a97ab}
.pokenow-static .meta{color:#6f7d92;font-size:.8rem}
.pokenow-static .card{border:1px solid #263041;border-radius:.5rem;padding:.85rem;margin:.75rem 0}
.pokenow-static code{color:#e9eef8}
.pokenow-static footer{border-top:1px solid #263041;margin-top:2rem;padding:1rem 0;color:#6f7d92;font-size:.8rem}
</style>`;

/**
 * Korean navigation. Korean pages live under `/ko/` with a `<base>` at the site
 * root, so `./ko/…` stays in Korean and `./…` reaches the shared (English) pages.
 */
const NAV_KO = [
  ['PokeNow 홈', './ko/'],
  ['성지 목록', './ko/hotspots'],
  ['가이드', './ko/guides'],
  ['이벤트', './events'],
  ['커뮤니티', './communities'],
  ['선정 기준', './methodology'],
  ['English', './'],
] as const;

type StaticLocale = 'en' | 'ko';

function siteHeader(locale: StaticLocale = 'en'): string {
  const nav = locale === 'ko' ? NAV_KO : NAV;
  const label = locale === 'ko' ? '사이트' : 'Site';
  return `<header class="site"><nav class="site" aria-label="${label}">${nav
    .map(([text, href]) => `<a href="${href}">${esc(text)}</a>`)
    .join('')}</nav></header>`;
}

function siteFooter(locale: StaticLocale = 'en'): string {
  if (locale === 'ko') {
    return `<footer>PokeNow는 팬이 만든 비공식 Pokémon GO 도구입니다. Scopely, Nintendo, The Pokémon Company와 관련이 없습니다. 체육관이나 포켓스톱 위치는 공개하지 않습니다. <a href="${REPO_URL}">GitHub 소스</a>.</footer>`;
  }
  return `<footer>PokeNow is a fan-made, unofficial Pokémon GO utility. Not affiliated with Scopely, Nintendo or The Pokémon Company. No Gym or PokéStop locations are published. <a href="${REPO_URL}">Source on GitHub</a>.</footer>`;
}

/** Visible static page shell. React replaces this exactly when it mounts. */
export function staticBody(main: string, locale: StaticLocale = 'en'): string {
  return `<div class="pokenow-static">${siteHeader(locale)}<main class="wrap">${main}</main>${siteFooter(locale)}</div>`;
}

function list(title: string, items?: readonly string[]): string {
  if (!items || items.length === 0) return '';
  return `<h3>${esc(title)}</h3>${bulletList(items)}`;
}

function bulletList(items: readonly string[]): string {
  return `<ul>${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
}

function sourceList(sources: readonly { label: string; url: string }[]): string {
  if (sources.length === 0) return '';
  return `<h2>Sources</h2><ul>${sources
    .map(
      (source) =>
        `<li><a href="${esc(source.url)}" rel="noopener noreferrer">${esc(source.label)}</a></li>`,
    )
    .join('')}</ul>`;
}

/* ------------------------------------------------------------------ */
/* Page bodies                                                         */
/* ------------------------------------------------------------------ */

const HOME_INTRO =
  'PokeNow finds the best Pokémon GO raid hotspot right now. It reads each spot’s real local time ' +
  'from its IANA time zone, follows the community event schedule for Raid Hour, Spotlight Hour, ' +
  'Raid Day and Community Day, and explains why the top spot was chosen.';

function homeBody(): string {
  const spots = HOTSPOTS.map((h) => {
    const editorial = getHotspotContent(h.id);
    const excerpt = editorial?.overview
      ? `${esc(editorial.overview.slice(0, 180))}${editorial.overview.length > 180 ? '…' : ''}`
      : '';
    return `<li><a href="./${h.id}"><strong>${esc(h.city)}</strong> — ${esc(h.spot)}</a><br><span class="dim">${esc(
      h.timeZone,
    )}</span>${excerpt ? `<br>${excerpt}` : ''}</li>`;
  }).join('');

  return [
    '<h1>PokeNow — best raid spot right now</h1>',
    `<p>${esc(HOME_INTRO)}</p>`,
    '<p>PokeNow does not measure live player counts, lobby sizes or Gym locations. The recommendation is a schedule and local-time model; a feed-confirmed event is a fact from the community calendar, not proof that players are there now.</p>',
    '<h2>How the pick works</h2>',
    '<p>Spots are ordered by arrival tier: the 18:00–19:00 local evening window first, then the 11:00–20:00 peak window, then everything else. A confirmed Raid Hour or Raid Day outranks a Spotlight Hour or a plain local-time estimate. Ties break by the soonest window, the shorter cooldown wait, distance and finally a stable id.</p>',
    '<p>Read the <a href="./methodology">methodology</a>, <a href="./guides/how-pokenow-recommends">how PokeNow recommends a spot</a>, or open the full <a href="./hotspots">hotspot directory</a>.</p>',
    '<h2>Every hotspot</h2>',
    `<ul>${spots}</ul>`,
  ].join('\n');
}

function hotspotBody(h: Hotspot, editorial?: HotspotEditorialContent): string {
  const parts: string[] = [
    `<p class="meta"><a href="./">PokeNow</a> / <a href="./hotspots">Hotspots</a></p>`,
    `<h1>${esc(h.city)} — ${esc(h.spot)}</h1>`,
    `<p class="dim">${esc(h.region)} · <code>${esc(h.timeZone)}</code> · ${esc(h.countryCode)}</p>`,
    `<p>Coordinates: <code>${h.lat.toFixed(4)}, ${h.lng.toFixed(4)}</code>. The local clock is resolved from the IANA time zone, so daylight saving is handled by the browser’s time-zone data.</p>`,
  ];
  if (h.note) parts.push(`<p>${esc(h.note)}</p>`);

  if (editorial) {
    parts.push(`<h2>Place and play guide</h2>`, `<p>${esc(editorial.overview)}</p>`);
    if (editorial.selectionReason) {
      parts.push(`<h2>Why this spot</h2>`, `<p>${esc(editorial.selectionReason)}</p>`);
    }
    parts.push(
      list('Getting there', editorial.transitNotes),
      list('Access', editorial.accessNotes),
      list('Playing here', editorial.localPlayNotes),
      list('Events', editorial.eventNotes),
      list('Community', editorial.communityNotes),
    );
    if (editorial.nearbyComparison) {
      parts.push(`<h2>Compared with nearby spots</h2>`, `<p>${esc(editorial.nearbyComparison)}</p>`);
    }
    if (editorial.limitationsNote) {
      parts.push(`<p class="meta">${esc(editorial.limitationsNote)}</p>`);
    }
    parts.push(sourceList(editorial.sources));
    if (editorial.lastVerified) {
      parts.push(`<p class="meta">Last verified: ${esc(editorial.lastVerified)}</p>`);
    }
  } else {
    parts.push('<p>No verified editorial notes are published for this spot yet.</p>');
  }

  parts.push(
    '<p>PokeNow does not publish Gym or PokéStop locations or counts, and does not measure live player activity. Check <a href="https://campfire.scopely.com/en/" rel="noopener noreferrer">Campfire</a> and the <a href="https://pokemongo.com/news" rel="noopener noreferrer">official news</a> before travelling.</p>',
    '<p><a href="./hotspots">All hotspots</a> · <a href="./methodology">Methodology</a> · <a href="./contact">Report a correction</a></p>',
  );
  return parts.join('\n');
}

function hotspotsBody(): string {
  const items = HOTSPOTS.map((h) => {
    const editorial = getHotspotContent(h.id);
    const excerpt = editorial?.overview
      ? `${esc(editorial.overview.slice(0, 200))}${editorial.overview.length > 200 ? '…' : ''}`
      : 'No editorial overview yet.';
    return `<li><h2><a href="./${h.id}">${esc(h.city)} — ${esc(h.spot)}</a></h2><p class="meta">${esc(
      h.region,
    )} · ${esc(h.timeZone)}</p><p>${excerpt}</p></li>`;
  }).join('');
  return [
    '<h1>Pokémon GO hotspot directory</h1>',
    '<p>Every reference point PokeNow tracks, grouped by region and time zone. These are public places and landmarks, not Gym or PokéStop locations, and their editorial notes are dated and sourced.</p>',
    `<ul>${items}</ul>`,
    '<p>Open the <a href="./">interactive map and ranking</a> for live local clocks.</p>',
  ].join('');
}

function eventsBody(upcoming = ''): string {
  return [
    '<h1>Pokémon GO event schedule</h1>',
    upcoming,
    '<p>The weekly convention is Raid Hour on Wednesday 18:00–19:00 local time and Spotlight Hour on Thursday at the same hour. Community Day and Raid Day use longer windows. Any of these can be moved, extended or skipped, so confirm the date before you travel.</p>',
    '<h2>Where the data comes from</h2>',
    '<p>PokeNow reads ScrapedDuck, an open JSON mirror of the Leek Duck community calendar. It is unofficial and cached in the browser for 30 minutes. A timestamp without a trailing Z is a local wall-clock time that runs in every zone in turn; a timestamp with Z is one global instant.</p>',
    '<p>When the feed loads and lists no hourly event on a date, PokeNow does not invent one. When the feed is unavailable, it falls back to the Wednesday Raid Hour and Thursday Spotlight Hour convention and labels the result as an estimate.</p>',
    '<h2>Official sources</h2>',
    '<ul><li><a href="https://pokemongo.com/news" rel="noopener noreferrer">Pokémon GO official news</a></li><li><a href="https://leekduck.com/events/" rel="noopener noreferrer">Leek Duck event calendar (unofficial)</a></li><li><a href="https://campfire.scopely.com/en/" rel="noopener noreferrer">Pokémon GO Campfire</a></li></ul>',
    '<p><a href="./">Open the live event view</a> · <a href="./guides/find-next-raid-hour">How to find the next Raid Hour</a> · <a href="./timeline">Global timeline</a></p>',
  ].join('');
}

function timelineBody(): string {
  return [
    '<h1>Global event timeline</h1>',
    '<p>Local-time events sweep around the world. Auckland reaches 18:00 first, then Sydney, Japan and Korea, Singapore and Taipei, Dubai, Europe, and finally the Americas. The gap changes with daylight saving, but the order does not.</p>',
    '<p>The timeline groups hotspots by their current UTC offset and shows when each wave reaches an event window. It is derived from the community event feed and each spot’s IANA time zone — there are no activity curves or player counts.</p>',
    '<h2>Why the order matters</h2>',
    '<p>A player can finish an hour in one region and still have hours left before the same local time arrives further west. Once the Americas pass 19:00, the wave is over for the day apart from events that use a fixed UTC start.</p>',
    '<h2>Read more</h2>',
    '<ul><li><a href="./guides/global-event-time-zones">Global event time zones and daylight saving</a></li><li><a href="./guides/find-next-raid-hour">How to find the next Raid Hour anywhere</a></li><li><a href="./events">Event schedule</a></li></ul>',
  ].join('');
}

function communitiesBody(): string {
  const listings =
    COMMUNITIES.length === 0
      ? '<p>No verified community listings are published yet. The directory is opt-in and reviewed; an empty list does not mean no local group exists.</p>'
      : `<ul>${COMMUNITIES.map(
          (c) =>
            `<li><strong>${esc(c.name)}</strong> — ${esc(c.platform)} · ${esc(c.languages.join(', '))}<br><a href="${esc(
              c.url,
            )}" rel="noopener noreferrer">Public invite</a></li>`,
        ).join('')}</ul>`;
  return [
    '<h1>Raid community directory</h1>',
    '<p>PokeNow lists public Pokémon GO communities that have submitted a working invite and confirmed that they do not allow spoofing, account trading, bots or cheat tools. Listing is free and reviewed by a maintainer.</p>',
    listings,
    '<h2>Find people safely</h2>',
    '<p>Start with Campfire, the official companion app, then check that a group has recent messages, named admins and a clear local focus. Never share your password or a login code.</p>',
    '<ul><li><a href="https://campfire.scopely.com/en/" rel="noopener noreferrer">Pokémon GO Campfire</a></li><li><a href="./guides/local-pokemon-go-communities">Finding a local community safely</a></li><li><a href="./contact">Suggest or correct a listing</a></li></ul>',
  ].join('');
}

function guidesBody(): string {
  const items = GUIDES.map(
    (guide) =>
      `<li><h2><a href="./guides/${guide.slug}">${esc(guide.title)}</a></h2><p>${esc(guide.summary)}</p><p class="meta">${guide.readingMinutes} min read · Last verified ${esc(
        guide.lastVerified,
      )}</p></li>`,
  ).join('');
  return [
    '<h1>Guides</h1>',
    '<p>Original, practical articles about event timing, time zones, the ranking and finding a local community. Each one is dated and lists its sources.</p>',
    `<ul>${items}</ul>`,
  ].join('');
}

function guideBody(guide: GuideArticle): string {
  const sections = guide.sections
    .map(
      (section) =>
        `<h2>${esc(section.heading)}</h2>${section.paragraphs
          .map((paragraph) => `<p>${esc(paragraph)}</p>`)
          .join('')}${section.bullets ? bulletList(section.bullets) : ''}`,
    )
    .join('\n');
  const related = GUIDES.filter((entry) => entry.slug !== guide.slug)
    .map((entry) => `<li><a href="./guides/${entry.slug}">${esc(entry.title)}</a></li>`)
    .join('');
  return [
    `<p class="meta"><a href="./">PokeNow</a> / <a href="./guides">Guides</a></p>`,
    `<h1>${esc(guide.title)}</h1>`,
    `<p>${esc(guide.summary)}</p>`,
    `<p class="meta">${guide.readingMinutes} min read · Last verified ${esc(guide.lastVerified)}</p>`,
    sections,
    sourceList(guide.sources),
    `<h2>Related guides</h2><ul>${related}</ul>`,
  ].join('\n');
}

function methodologyBody(): string {
  return [
    '<h1>Methodology</h1>',
    '<p>How a spot gets its rank, what the data actually is, and what PokeNow cannot tell you. Everything here is a planning model built from clock times and a community schedule; none of it is live player telemetry.</p>',
    '<h2>1. Ranking tiers</h2>',
    '<p>Each hotspot is classified by its own IANA time zone. Golden is 18:00–19:00 local, the hour that usually hosts Raid Hour and Spotlight Hour. Peak is 11:00–20:00 local outside that hour. Everything else is Upcoming.</p>',
    '<p>A verified scheduled event from the feed — Raid Hour, Spotlight Hour, Raid Day or Community Day — replaces the generic estimate for that local date, and its real start and end times are used. A plain 18:00–19:00 window with no scheduled event is labelled as an estimate, never as a Raid Hour.</p>',
    '<h2>2. Event feed and weekly fallback</h2>',
    '<p>Event data comes from ScrapedDuck, an open JSON mirror of the Leek Duck community calendar. It is unofficial and cached in the browser for 30 minutes. Local wall-clock times (no trailing Z) run at that time in every zone in turn; UTC times (with Z) are one global instant.</p>',
    '<p>If the feed has loaded and lists no hourly event on a date, PokeNow does not invent one. If the feed is unavailable, it falls back to the regular weekly rule: Raid Hour on Wednesday and Spotlight Hour on Thursday, 18:00–19:00 local. That fallback can be wrong on a skipped or moved week.</p>',
    '<h2>3. Tie-breaking order</h2>',
    '<ol><li>Scheduled event before a local-time estimate</li><li>Better arrival tier</li><li>Next window opens sooner</li><li>Shorter cooldown wait (10-minute buckets)</li><li>Closer to your last action</li><li>Stable hotspot id (alphabetical)</li></ol>',
    '<h2>4. What PokeNow does not measure</h2>',
    '<p>PokeNow does not measure live player counts, raid lobby sizes, spawn activity, or Gym and PokéStop locations. It has no access to the game’s servers. Every “best spot” is a planning suggestion from local time, the community schedule and, if you set it, your cooldown state.</p>',
    '<h2>5. Cooldown reference limits</h2>',
    '<p>The distance cooldown table is an unofficial community compilation. The game operator has never published one, sources disagree by several minutes in the mid-range, and it is not real-world travel time. It is not a guarantee of account safety or Terms of Service compliance. Play legitimately and follow the Pokémon GO Terms of Service.</p>',
    '<h2>6. Corrections</h2>',
    `<p>Spotted an outdated place, a time-zone mistake or a schedule problem? Use the <a href="./contact">contact page</a> or open an issue at <a href="${REPO_URL}/issues/new/choose" rel="noopener noreferrer">GitHub Issues</a>. Reports are reviewed by a maintainer; nothing is changed automatically.</p>`,
  ].join('\n');
}

function aboutBody(): string {
  return [
    '<h1>About PokeNow</h1>',
    '<p>PokeNow is a small, independent utility for figuring out where the local raid window is open right now. It shows each hotspot’s real local clock, the community event schedule, and a cooldown-aware ranking. It has no account system and no backend database.</p>',
    '<h2>Independent and unofficial</h2>',
    '<p>PokeNow is a fan-made project. It is not affiliated with, endorsed by or operated by Scopely, Nintendo, The Pokémon Company or Niantic. Pokémon GO and all related names are trademarks of their respective owners. The site does not provide or endorse location-changing tools, modified clients, account trading or any other practice that violates the game’s Terms of Service.</p>',
    '<h2>Source-available, not open source</h2>',
    `<p>The source is published under the PolyForm Noncommercial 1.0.0 licence. That makes it source-available: you may read it and use it for noncommercial purposes under the licence terms, but it is not an open-source licence. The repository’s <a href="${REPO_URL}/blob/main/LICENSE" rel="noopener noreferrer">LICENSE file</a> is the authoritative text. Outside pull requests are not accepted; feedback arrives as issues.</p>`,
    '<h2>What the data is</h2>',
    '<p>Hotspots are public places and landmarks suggested by the community and reviewed by a maintainer. They are reference points, not claims about Gym density, spawn rates or crowd levels. The event schedule comes from an unofficial community mirror; official announcements always take precedence.</p>',
    '<p>Nothing is sent to a PokeNow server. Pins, the selected language, the cooldown origin and the cached event feed stay in your browser’s localStorage. See the <a href="./privacy.html">privacy policy</a>.</p>',
    '<h2>Feedback and corrections</h2>',
    `<p>Corrections and suggestions go through <a href="./contact">the contact page</a> or the public issue tracker at <a href="${REPO_URL}/issues/new/choose" rel="noopener noreferrer">GitHub Issues</a>. A maintainer reviews every report before anything is changed.</p>`,
  ].join('\n');
}

function contactBody(): string {
  return [
    '<h1>Contact and corrections</h1>',
    '<p>PokeNow has no support inbox, no phone number and no account system. Reports go to a public, reviewed queue: either the in-site form (when configured) or the repository’s issue forms.</p>',
    '<h2>What you can report</h2>',
    '<ul><li>Hotspot coordinates that are wrong, outdated or point at a place the public cannot enter.</li><li>Access, transit or opening-hours changes on a place guide.</li><li>Event schedule problems: a missing, moved or skipped Raid Hour, Spotlight Hour or event window.</li><li>Translation problems on any page or label.</li><li>A public raid community that should be added to, or removed from, the directory.</li></ul>',
    '<h2>Where to send it</h2>',
    `<ul><li><a href="${REPO_URL}/issues/new?template=hotspot.yml" rel="noopener noreferrer">Report a hotspot or coordinate error</a></li><li><a href="${REPO_URL}/issues/new?template=translation.yml" rel="noopener noreferrer">Report a translation problem</a></li><li><a href="${REPO_URL}/issues/new?template=community.yml" rel="noopener noreferrer">Suggest a community listing</a></li><li><a href="${REPO_URL}/issues/new/choose" rel="noopener noreferrer">Anything else on GitHub Issues</a></li></ul>`,
    '<p class="meta">Reports are public. Do not include account credentials, personal data or anyone else’s private information. PokeNow cannot help with account bans, lost items or in-game support requests; those belong with the game’s official support channels.</p>',
  ].join('\n');
}

function notFoundBody(): string {
  return [
    '<p class="meta">404</p>',
    '<h1>This page was not found</h1>',
    '<p>PokeNow could not find this page. The address may be mistyped, or the page may have moved. Nothing was redirected.</p>',
    '<h2>Helpful pages</h2>',
    '<ul><li><a href="./">Home</a></li><li><a href="./hotspots">Hotspot directory</a></li><li><a href="./events">Events</a></li><li><a href="./timeline">Timeline</a></li><li><a href="./guides">Guides</a></li><li><a href="./methodology">Methodology</a></li><li><a href="./about">About</a></li><li><a href="./contact">Contact</a></li></ul>',
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* Korean pages (/ko/…)                                                */
/* ------------------------------------------------------------------ */

/**
 * Korean city names for the static Korean pages' titles and headings only, so
 * Korean searches ("서울 레이드") match. The app itself keeps hotspot names in
 * English on purpose (see CLAUDE.md); a spot without an entry falls back to its
 * English city name.
 */
export const KO_CITY_NAMES: Readonly<Record<string, string>> = {
  'pier-39': '샌프란시스코',
  'rose-bowl': '패서디나',
  'new-york-midtown': '뉴욕',
  chancay: '찬카이',
  'sao-paulo-consolacao': '상파울루',
  'seville-setas': '세비야',
  zaragoza: '사라고사',
  budapest: '부다페스트',
  larissa: '라리사',
  'izmir-bornova': '이즈미르',
  'dubai-marina': '두바이',
  'singapore-marina-bay': '싱가포르',
  'taipei-main-station': '타이베이',
  'seoul-city-hall': '서울',
  'osaka-tennoji': '오사카',
  'nagoya-tsurumai': '나고야',
  'tokyo-harajuku': '도쿄',
  'sydney-circular-quay': '시드니',
  'auckland-aotea-square': '오클랜드',
};

const koCity = (h: Hotspot) => KO_CITY_NAMES[h.id] ?? h.city;

/** A Korean page exists for a hotspot only when its Korean profile is curated and indexable. */
export const koHotspotIndexable = (id: string): boolean => KO_HOTSPOT_CONTENT[id]?.indexable === true;

/** Korean guides that have an English original (the same slug). */
export const koGuides = (): readonly GuideArticle[] =>
  KO_GUIDES.filter((guide) => GUIDES.some((entry) => entry.slug === guide.slug));

const KO_HOME_INTRO =
  'PokeNow는 지금 가장 좋은 Pokémon GO(포켓몬고) 레이드 성지를 골라 줍니다. 각 성지의 IANA 시간대로 실제 현지 시각을 계산하고, ' +
  '레이드 아워·스포트라이트 아워·레이드 데이·커뮤니티 데이 일정을 커뮤니티 이벤트 피드에서 읽어, 왜 그 성지를 골랐는지 함께 설명합니다.';

function koHomeBody(): string {
  const spots = HOTSPOTS.filter((h) => koHotspotIndexable(h.id))
    .map((h) => {
      const overview = KO_HOTSPOT_CONTENT[h.id]?.overview ?? '';
      const excerpt = overview ? `${esc(overview.slice(0, 120))}${overview.length > 120 ? '…' : ''}` : '';
      return `<li><a href="./ko/${h.id}"><strong>${esc(koCity(h))}</strong> — ${esc(h.spot)}</a><br><span class="dim">${esc(
        h.timeZone,
      )}</span>${excerpt ? `<br>${excerpt}` : ''}</li>`;
    })
    .join('');
  return [
    '<h1>PokeNow — 지금 가장 좋은 레이드 성지</h1>',
    `<p>${esc(KO_HOME_INTRO)}</p>`,
    '<p>원격 레이드 패스로 해외 레이드 아워를 챙기거나, 쿨타임을 고려해 다음 성지를 정할 때 쓰는 도구입니다. 회원가입이나 앱 설치 없이 무료로 쓸 수 있습니다.</p>',
    '<p>PokeNow는 실시간 접속자 수, 로비 인원, 체육관 위치를 측정하지 않습니다. 추천은 현지 시각과 일정에 기반한 모델이며, 피드로 확인된 이벤트도 지금 그곳에 플레이어가 있다는 증거는 아닙니다.</p>',
    '<h2>추천 방식</h2>',
    '<p>현지 저녁 18:00–19:00 창(레이드 아워·스포트라이트 아워 시간대)을 가장 먼저, 그다음 11:00–20:00 활동 시간대, 나머지 순으로 정렬합니다. 일정으로 확인된 레이드 아워·레이드 데이가 스포트라이트 아워나 단순 현지 시각 추정보다 앞섭니다. 동률이면 창이 더 빨리 열리는 곳, 쿨타임 대기가 짧은 곳, 가까운 곳 순입니다.</p>',
    '<p><a href="./ko/guides/how-pokenow-recommends">PokeNow의 추천 방식</a>과 <a href="./ko/guides/find-next-raid-hour">다음 레이드 아워 찾는 법</a>을 읽어 보거나, <a href="./ko/hotspots">전체 성지 목록</a>을 열어 보세요.</p>',
    '<h2>성지 목록</h2>',
    `<ul>${spots}</ul>`,
  ].join('\n');
}

function koHotspotsBody(): string {
  const items = HOTSPOTS.filter((h) => koHotspotIndexable(h.id))
    .map((h) => {
      const overview = KO_HOTSPOT_CONTENT[h.id]?.overview ?? '';
      const excerpt = `${esc(overview.slice(0, 160))}${overview.length > 160 ? '…' : ''}`;
      return `<li><h2><a href="./ko/${h.id}">${esc(koCity(h))} — ${esc(h.spot)}</a></h2><p class="meta">${esc(
        h.region,
      )} · ${esc(h.timeZone)}</p><p>${excerpt}</p></li>`;
    })
    .join('');
  return [
    '<h1>Pokémon GO 레이드 성지 목록</h1>',
    '<p>PokeNow가 추적하는 레이드 성지를 지역과 시간대별로 정리했습니다. 모두 공개된 장소와 랜드마크이며 체육관이나 포켓스톱 위치가 아닙니다. 각 장소 안내에는 확인 날짜와 출처가 있습니다.</p>',
    `<ul>${items}</ul>`,
    '<p>실시간 현지 시각과 지도는 <a href="./ko/">PokeNow 홈</a>에서 볼 수 있습니다.</p>',
  ].join('');
}

function koHotspotBody(h: Hotspot, editorial: HotspotEditorialContent): string {
  const parts: string[] = [
    `<p class="meta"><a href="./ko/">PokeNow</a> / <a href="./ko/hotspots">성지 목록</a></p>`,
    `<h1>${esc(koCity(h))} 레이드 성지 — ${esc(h.spot)}</h1>`,
    `<p class="dim">${esc(h.region)} · <code>${esc(h.timeZone)}</code> · ${esc(h.countryCode)}</p>`,
    `<p>좌표: <code>${h.lat.toFixed(4)}, ${h.lng.toFixed(4)}</code>. 현지 시각은 IANA 시간대로 계산하므로 서머타임도 브라우저의 시간대 데이터로 자동 반영됩니다.</p>`,
  ];
  const note = KO_SPOT_NOTES[h.id];
  if (note) parts.push(`<p>${esc(note)}</p>`);
  parts.push(`<h2>장소와 플레이 안내</h2>`, `<p>${esc(editorial.overview)}</p>`);
  if (editorial.selectionReason) parts.push(`<h2>이 성지를 고른 이유</h2>`, `<p>${esc(editorial.selectionReason)}</p>`);
  parts.push(
    list('가는 방법', editorial.transitNotes),
    list('출입', editorial.accessNotes),
    list('현장 플레이', editorial.localPlayNotes),
    list('이벤트', editorial.eventNotes),
    list('커뮤니티', editorial.communityNotes),
  );
  if (editorial.nearbyComparison) parts.push(`<h2>주변 성지와 비교</h2>`, `<p>${esc(editorial.nearbyComparison)}</p>`);
  if (editorial.limitationsNote) parts.push(`<p class="meta">${esc(editorial.limitationsNote)}</p>`);
  parts.push(sourceList(editorial.sources).replace('<h2>Sources</h2>', '<h2>출처</h2>'));
  if (editorial.lastVerified) parts.push(`<p class="meta">마지막 확인: ${esc(editorial.lastVerified)}</p>`);
  parts.push(
    '<p>PokeNow는 체육관·포켓스톱 위치나 개수를 공개하지 않고, 실시간 플레이어 활동을 측정하지 않습니다. 이동 전에 <a href="https://campfire.scopely.com/en/" rel="noopener noreferrer">Campfire</a>와 <a href="https://pokemongo.com/news" rel="noopener noreferrer">공식 뉴스</a>를 확인하세요.</p>',
    `<p><a href="./ko/hotspots">전체 성지</a> · <a href="./${h.id}">English</a> · <a href="./contact">정정 제보</a></p>`,
  );
  return parts.join('\n');
}

function koGuidesBody(): string {
  const items = koGuides()
    .map(
      (guide) =>
        `<li><h2><a href="./ko/guides/${guide.slug}">${esc(guide.title)}</a></h2><p>${esc(guide.summary)}</p><p class="meta">${
          guide.readingMinutes
        }분 분량 · 마지막 확인 ${esc(guide.lastVerified)}</p></li>`,
    )
    .join('');
  return [
    '<h1>가이드</h1>',
    '<p>이벤트 시간, 시간대, 추천 방식, 현지 커뮤니티 찾기에 관한 직접 쓴 실용 가이드입니다. 모든 글에 확인 날짜와 출처가 있습니다.</p>',
    `<ul>${items}</ul>`,
  ].join('');
}

function koGuideBody(guide: GuideArticle): string {
  const sections = guide.sections
    .map(
      (section) =>
        `<h2>${esc(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}${
          section.bullets ? bulletList(section.bullets) : ''
        }`,
    )
    .join('\n');
  const related = koGuides()
    .filter((entry) => entry.slug !== guide.slug)
    .map((entry) => `<li><a href="./ko/guides/${entry.slug}">${esc(entry.title)}</a></li>`)
    .join('');
  return [
    `<p class="meta"><a href="./ko/">PokeNow</a> / <a href="./ko/guides">가이드</a></p>`,
    `<h1>${esc(guide.title)}</h1>`,
    `<p>${esc(guide.summary)}</p>`,
    `<p class="meta">${guide.readingMinutes}분 분량 · 마지막 확인 ${esc(guide.lastVerified)}</p>`,
    sections,
    sourceList(guide.sources).replace('<h2>Sources</h2>', '<h2>출처</h2>'),
    `<h2>관련 가이드</h2><ul>${related}</ul>`,
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* Meta, JSON-LD and HTML assembly                                     */
/* ------------------------------------------------------------------ */

export interface PageMeta {
  title: string;
  description: string;
  /** Absolute canonical URL; omitted for the 404 page. */
  url?: string;
  body: string;
  /** Name of a 1200×630 image in public/og/ (made by `npm run og`). */
  ogImage: string;
  ogAlt: string;
  robots?: string;
  /** Truthful structured data for this page. */
  jsonLd?: unknown;
  /** Emitted before other relative links, e.g. `../` on `/guides/<slug>.html`. */
  baseHref?: string;
  /** `<html lang>` for this page; the template says `en`. */
  lang?: string;
  /** Open Graph locale, e.g. `ko_KR`. */
  ogLocale?: string;
  /** Language versions of this page (hreflang), including the page itself. */
  alternates?: readonly { hreflang: string; href: string }[];
}

/** Large preview card when the page has its own image, otherwise the app icon. */
function ogImageTags(meta: PageMeta, siteUrl: string, hasOgImage: (fileName: string) => boolean): string[] {
  if (hasOgImage(meta.ogImage)) {
    return [
      `<meta property="og:image" content="${esc(siteUrl)}og/${esc(meta.ogImage)}" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
      `<meta property="og:image:alt" content="${esc(meta.ogAlt)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
    ];
  }
  return [
    `<meta property="og:image" content="${esc(siteUrl)}icons/icon-512.png" />`,
    `<meta name="twitter:card" content="summary" />`,
  ];
}

export function applyMeta(
  html: string,
  meta: PageMeta,
  siteUrl: string,
  hasOgImage: (fileName: string) => boolean = (fileName) => existsSync(resolve(OG_DIR, fileName)),
): string {
  const head = [
    ...(meta.url ? [`<link rel="canonical" href="${esc(meta.url)}" />`] : []),
    ...(meta.robots ? [`<meta name="robots" content="${esc(meta.robots)}" />`] : []),
    ...(meta.alternates ?? []).map(
      (alt) => `<link rel="alternate" hreflang="${esc(alt.hreflang)}" href="${esc(alt.href)}" />`,
    ),
    `<meta property="og:type" content="website" />`,
    ...(meta.ogLocale ? [`<meta property="og:locale" content="${esc(meta.ogLocale)}" />`] : []),
    `<meta property="og:site_name" content="${esc(DEFAULT_SITE)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    ...(meta.url ? [`<meta property="og:url" content="${esc(meta.url)}" />`] : []),
    ...ogImageTags(meta, siteUrl, hasOgImage),
    ...(meta.jsonLd ? [jsonLd(meta.jsonLd)] : []),
    STATIC_STYLE,
  ].join('\n    ');

  let out = meta.baseHref ? html.replace('<head>', `<head>\n    <base href="${esc(meta.baseHref)}" />`) : html;
  if (meta.lang) out = out.replace(/<html lang="[^"]*"/, `<html lang="${esc(meta.lang)}"`);

  out = out
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${esc(meta.description)}" />`)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${meta.body}</div>`);

  return out;
}

/** Removes AdSense loader/meta tags so the 404 page never requests or reports an ad. */
export function stripAdsense(html: string): string {
  return html
    .replace(/\s*<meta\s+name="google-adsense-account"[^>]*>/g, '')
    .replace(/\s*<script[^>]*\bid="adsbygoogle-js"[\s\S]*?<\/script>/g, '');
}

const siteSchema = (base: string, description: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: DEFAULT_SITE, alternateName: 'pokenow.cc', url: base },
    {
      '@type': 'WebApplication',
      name: DEFAULT_SITE,
      url: base,
      description,
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
    },
  ],
});

const webPageSchema = (base: string, name: string, description: string, url: string) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name,
  description,
  url,
  isPartOf: { '@type': 'WebSite', name: DEFAULT_SITE, url: base },
});

const placeSchema = (h: Hotspot, editorial: HotspotEditorialContent | undefined, url: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Place',
  name: `${h.city}, ${h.spot}`,
  description: editorial?.overview,
  url,
  geo: { '@type': 'GeoCoordinates', latitude: h.lat, longitude: h.lng },
});

const articleSchema = (base: string, guide: GuideArticle, url: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: guide.title,
  description: guide.summary,
  dateModified: guide.lastVerified,
  mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  isPartOf: { '@type': 'WebSite', name: DEFAULT_SITE, url: base },
});

/* ------------------------------------------------------------------ */
/* Generation                                                          */
/* ------------------------------------------------------------------ */

export interface SitePage {
  fileName: string;
  source: string;
}

export interface SitePagesInput {
  template: string;
  siteUrl: string;
  /** Injectable check for public/og images; tests pass `() => false`. */
  hasOgImage?: (fileName: string) => boolean;
  /** Community event feed read at build time; empty or absent keeps the events page generic. */
  events?: readonly GoEvent[];
  /** Build time (tests pin it). */
  now?: Date;
}

const normalizeBase = (siteUrl: string) => (siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`);

/** Build every static page from the built index.html template. Pure apart from the OG check. */
export function renderSitePages({ template, siteUrl, hasOgImage, events = [], now = new Date() }: SitePagesInput): SitePage[] {
  const base = normalizeBase(siteUrl);
  const pages: SitePage[] = [];
  const eventsMeta = eventsPageMeta(events, now);
  const koBase = `${base}ko/`;
  /** hreflang set for a page that exists in both English and Korean. */
  const pair = (en: string, ko: string) => [
    { hreflang: 'en', href: en },
    { hreflang: 'ko', href: ko },
    { hreflang: 'x-default', href: en },
  ];
  const koGuideSlugs = new Set(koGuides().map((guide) => guide.slug));
  const koSpotFor = (h: Hotspot) => getHotspotContent(h.id)?.indexable === true && koHotspotIndexable(h.id);

  const homeDescription =
    'Find the best Pokémon GO raid hotspot right now: live local times, Raid Hour and Spotlight Hour status, and one-click coordinates for hotspots around the world.';
  pages.push({
    fileName: 'index.html',
    source: applyMeta(
      template,
      {
        title: 'PokeNow — Pokémon GO Raid Hotspots & Live Raid Hour Times',
        description: homeDescription,
        url: base,
        ogImage: 'home.png',
        ogAlt: 'PokeNow: best raid spot, right now',
        body: staticBody(homeBody()),
        jsonLd: siteSchema(base, homeDescription),
        alternates: pair(base, koBase),
      },
      base,
      hasOgImage,
    ),
  });

  const infoPages: {
    fileName: string;
    path: string;
    title: string;
    description: string;
    body: string;
    ogImage: string;
  }[] = [
    {
      fileName: 'hotspots.html',
      path: 'hotspots',
      title: 'Pokémon GO hotspot directory — local times and place guides | PokeNow',
      description:
        'Every PokeNow hotspot with its time zone, region and a verified place overview: public landmarks to plan a raid session around, not Gym locations.',
      body: hotspotsBody(),
      ogImage: 'hotspots.png',
    },
    {
      fileName: 'events.html',
      path: 'events',
      title: eventsMeta?.title ?? 'Pokémon GO event schedule: Raid Hour and Spotlight Hour | PokeNow',
      description:
        eventsMeta?.description ??
        'How PokeNow reads the community event feed for Raid Hour, Spotlight Hour, Raid Day and Community Day, and when it falls back to the weekly rule.',
      body: eventsBody(upcomingEventsHtml(events, now)),
      ogImage: 'events.png',
    },
    {
      fileName: 'timeline.html',
      path: 'timeline',
      title: 'Global Pokémon GO event timeline — east to west | PokeNow',
      description:
        'Local-time Pokémon GO events sweep around the world from Auckland to the Americas. See how the timeline groups hotspots and why the order stays the same.',
      body: timelineBody(),
      ogImage: 'timeline.png',
    },
    {
      fileName: 'communities.html',
      path: 'communities',
      title: 'Pokémon GO raid community directory | PokeNow',
      description:
        'A free, reviewed directory of public Pokémon GO communities. Find people to raid with safely, starting with the official Campfire app.',
      body: communitiesBody(),
      ogImage: 'communities.png',
    },
    {
      fileName: 'guides.html',
      path: 'guides',
      title: 'Pokémon GO event timing and time zone guides | PokeNow',
      description:
        'Original guides on finding the next Raid Hour, reading event time zones and daylight saving, how the ranking works, and finding a local community.',
      body: guidesBody(),
      ogImage: 'guides.png',
    },
    {
      fileName: 'methodology.html',
      path: 'methodology',
      title: 'Methodology — how PokeNow ranks hotspots | PokeNow',
      description:
        'Ranking tiers, the community event feed and weekly fallback, the exact tie-breaking order, and the limits: no live player counts or Gym locations.',
      body: methodologyBody(),
      ogImage: 'methodology.png',
    },
    {
      fileName: 'about.html',
      path: 'about',
      title: 'About PokeNow — independent, unofficial, source-available | PokeNow',
      description:
        'PokeNow is a fan-made raid hotspot utility. Independent and unofficial, source-available under PolyForm Noncommercial 1.0.0, with no accounts or backend.',
      body: aboutBody(),
      ogImage: 'about.png',
    },
    {
      fileName: 'contact.html',
      path: 'contact',
      title: 'Contact and corrections | PokeNow',
      description:
        'Report hotspot coordinate errors, schedule problems, translation issues or community listings through the reviewed public issue queue.',
      body: contactBody(),
      ogImage: 'contact.png',
    },
  ];

  const koInfoPaths = new Set(['hotspots', 'guides']);
  for (const page of infoPages) {
    const url = `${base}${page.path}`;
    pages.push({
      fileName: page.fileName,
      source: applyMeta(
        template,
        {
          title: page.title,
          description: page.description,
          url,
          ogImage: page.ogImage,
          ogAlt: page.title.replace(/\s*\|\s*PokeNow$/, ''),
          body: staticBody(page.body),
          jsonLd: webPageSchema(base, page.title, page.description, url),
          alternates: koInfoPaths.has(page.path) ? pair(url, `${koBase}${page.path}`) : undefined,
        },
        base,
        hasOgImage,
      ),
    });
  }

  for (const guide of GUIDES) {
    const url = `${base}guides/${guide.slug}`;
    const title = `${guide.title} | PokeNow`;
    pages.push({
      fileName: `guides/${guide.slug}.html`,
      source: applyMeta(
        template,
        {
          title,
          description: guide.summary,
          url,
          ogImage: `guides/${guide.slug}.png`,
          ogAlt: guide.title,
          body: staticBody(guideBody(guide)),
          jsonLd: articleSchema(base, guide, url),
          // One directory deeper than the site root: `./` links and assets resolve
          // through the base to the root, exactly as the client router expects.
          baseHref: '../',
          alternates: koGuideSlugs.has(guide.slug) ? pair(url, `${koBase}guides/${guide.slug}`) : undefined,
        },
        base,
        hasOgImage,
      ),
    });
  }

  for (const h of HOTSPOTS) {
    const editorial = getHotspotContent(h.id);
    const indexable = editorial?.indexable === true;
    const url = `${base}${h.id}`;
    const title = `${h.city} raid hotspot: ${h.spot} — Raid Hour times | PokeNow`;
    const description = `Live local time in ${h.city}, Raid Hour and Spotlight Hour countdowns, and copyable coordinates (${h.lat.toFixed(
      4,
    )}, ${h.lng.toFixed(4)}) for ${h.spot}.`;
    pages.push({
      fileName: `${h.id}.html`,
      source: applyMeta(
        template,
        {
          title,
          description,
          url,
          ogImage: `${h.id}.png`,
          ogAlt: `${h.city}, ${h.spot} on PokeNow`,
          body: staticBody(hotspotBody(h, editorial)),
          // Thin profiles stay reachable but are kept out of the index.
          robots: indexable ? undefined : 'noindex, follow',
          jsonLd: indexable ? placeSchema(h, editorial, url) : undefined,
          alternates: koSpotFor(h) ? pair(url, `${koBase}${h.id}`) : undefined,
        },
        base,
        hasOgImage,
      ),
    });
  }

  // Korean pages: /ko/, /ko/hotspots, /ko/guides, /ko/guides/<slug>, /ko/<id>.
  // Each has `<html lang="ko">`, a `<base>` at the site root (so the shared
  // bundle and `./` links resolve exactly as on the English pages) and an
  // hreflang pair with its English original. The app reads the `/ko/` prefix
  // and renders in Korean (src/i18n/load.ts → localeFromPath).
  const koMeta = { lang: 'ko', ogLocale: 'ko_KR' } as const;
  const koHomeDescription =
    '지금 가장 좋은 Pokémon GO 레이드 성지를 찾아 드립니다. 전 세계 성지의 현지 시각, 레이드 아워·스포트라이트 아워 상태와 좌표 복사를 한 화면에서.';
  pages.push({
    fileName: 'ko/index.html',
    source: applyMeta(
      template,
      {
        ...koMeta,
        title: 'PokeNow — 포켓몬고 레이드 성지와 실시간 레이드 아워 시간',
        description: koHomeDescription,
        url: koBase,
        ogImage: 'home.png',
        ogAlt: 'PokeNow: 지금 가장 좋은 레이드 성지',
        body: staticBody(koHomeBody(), 'ko'),
        jsonLd: { ...siteSchema(base, koHomeDescription), inLanguage: 'ko' },
        baseHref: '../',
        alternates: pair(base, koBase),
      },
      base,
      hasOgImage,
    ),
  });

  const koInfoPages = [
    {
      path: 'hotspots',
      title: 'Pokémon GO 레이드 성지 목록 — 현지 시각과 장소 안내 | PokeNow',
      description:
        'PokeNow가 추적하는 전 세계 Pokémon GO 레이드 성지의 시간대, 지역, 확인된 장소 안내. 체육관 위치가 아닌 공개 랜드마크 기준입니다.',
      body: koHotspotsBody(),
      ogImage: 'hotspots.png',
    },
    {
      path: 'guides',
      title: '레이드 아워·이벤트 시간대 가이드 | PokeNow',
      description:
        '다음 레이드 아워 찾기, 이벤트 시간대와 서머타임 읽기, PokeNow 추천 방식, 안전하게 현지 커뮤니티 찾기에 관한 가이드.',
      body: koGuidesBody(),
      ogImage: 'guides.png',
    },
  ];
  for (const page of koInfoPages) {
    const url = `${koBase}${page.path}`;
    pages.push({
      fileName: `ko/${page.path}.html`,
      source: applyMeta(
        template,
        {
          ...koMeta,
          title: page.title,
          description: page.description,
          url,
          ogImage: page.ogImage,
          ogAlt: page.title.replace(/\s*\|\s*PokeNow$/, ''),
          body: staticBody(page.body, 'ko'),
          jsonLd: { ...webPageSchema(base, page.title, page.description, url), inLanguage: 'ko' },
          baseHref: '../',
          alternates: pair(`${base}${page.path}`, url),
        },
        base,
        hasOgImage,
      ),
    });
  }

  for (const guide of koGuides()) {
    const url = `${koBase}guides/${guide.slug}`;
    pages.push({
      fileName: `ko/guides/${guide.slug}.html`,
      source: applyMeta(
        template,
        {
          ...koMeta,
          title: `${guide.title} | PokeNow`,
          description: guide.summary,
          url,
          ogImage: `guides/${guide.slug}.png`,
          ogAlt: guide.title,
          body: staticBody(koGuideBody(guide), 'ko'),
          jsonLd: { ...articleSchema(base, guide, url), inLanguage: 'ko' },
          baseHref: '../../',
          alternates: pair(`${base}guides/${guide.slug}`, url),
        },
        base,
        hasOgImage,
      ),
    });
  }

  for (const h of HOTSPOTS) {
    const editorial = KO_HOTSPOT_CONTENT[h.id];
    if (!editorial || !koHotspotIndexable(h.id)) continue;
    const url = `${koBase}${h.id}`;
    const city = koCity(h);
    pages.push({
      fileName: `ko/${h.id}.html`,
      source: applyMeta(
        template,
        {
          ...koMeta,
          title: `${city} 레이드 성지: ${h.spot} — 레이드 아워 시간 | PokeNow`,
          description: `${city}(${h.city}) 현지 시각, 레이드 아워·스포트라이트 아워 카운트다운, ${h.spot} 좌표(${h.lat.toFixed(
            4,
          )}, ${h.lng.toFixed(4)}) 복사.`,
          url,
          ogImage: `${h.id}.png`,
          ogAlt: `PokeNow의 ${city} ${h.spot}`,
          body: staticBody(koHotspotBody(h, editorial), 'ko'),
          jsonLd: { ...placeSchema(h, editorial, url), name: `${city}, ${h.spot}`, inLanguage: 'ko' },
          baseHref: '../',
          // Pair only with an English page that is itself indexable.
          alternates: koSpotFor(h) ? pair(`${base}${h.id}`, url) : undefined,
        },
        base,
        hasOgImage,
      ),
    });
  }

  // 404.html: a real, honest 404. <base> keeps relative links working from a
  // nested unknown path; there is no redirect and no AdSense.
  const basePath = new URL(base).pathname;
  pages.push({
    fileName: '404.html',
    source: stripAdsense(
      applyMeta(
        template,
        {
          title: 'Page not found | PokeNow',
          description: 'This PokeNow page was not found. Use the directory, guides or home page to continue.',
          ogImage: 'home.png',
          ogAlt: 'PokeNow',
          robots: 'noindex',
          body: staticBody(notFoundBody()),
          baseHref: basePath,
        },
        base,
        hasOgImage,
      ),
    ),
  });

  // `lastmod` only where the content carries a real verification date; a build
  // date would claim every page changed on every deploy.
  const sitemapEntries: { loc: string; lastmod?: string }[] = [
    { loc: base },
    // The events page really changes with each build that read the feed.
    ...infoPages.map((page) => ({
      loc: `${base}${page.path}`,
      lastmod: page.path === 'events' && eventsMeta ? now.toISOString().slice(0, 10) : undefined,
    })),
    { loc: `${base}privacy.html` },
    ...GUIDES.map((guide) => ({ loc: `${base}guides/${guide.slug}`, lastmod: guide.lastVerified })),
    ...HOTSPOTS.filter((h) => getHotspotContent(h.id)?.indexable === true).map((h) => ({
      loc: `${base}${h.id}`,
      lastmod: getHotspotContent(h.id)?.lastVerified,
    })),
    { loc: koBase },
    ...koInfoPages.map((page) => ({ loc: `${koBase}${page.path}` })),
    ...koGuides().map((guide) => ({ loc: `${koBase}guides/${guide.slug}`, lastmod: guide.lastVerified })),
    ...HOTSPOTS.filter((h) => koHotspotIndexable(h.id)).map((h) => ({
      loc: `${koBase}${h.id}`,
      lastmod: KO_HOTSPOT_CONTENT[h.id]?.lastVerified,
    })),
  ];
  const isDate = (value?: string): value is string => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
  pages.push({
    fileName: 'sitemap.xml',
    source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries
      .map(
        (entry) =>
          `  <url><loc>${esc(entry.loc)}</loc>${isDate(entry.lastmod) ? `<lastmod>${entry.lastmod}</lastmod>` : ''}</url>`,
      )
      .join('\n')}\n</urlset>\n`,
  });
  pages.push({
    fileName: 'robots.txt',
    source: `User-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`,
  });

  return pages;
}

/** Reads the event feed once per build. Any failure means "no events", never a failed build. */
async function fetchEvents(): Promise<GoEvent[]> {
  if (process.env.POKENOW_STATIC_EVENTS === 'off') return [];
  try {
    const response = await fetch(FEED_URL, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseFeed(await response.json());
  } catch (error) {
    console.warn(`[site-pages] event feed unavailable, /events stays generic: ${(error as Error).message}`);
    return [];
  }
}

export function sitePages(siteUrl: string): Plugin {
  let events: GoEvent[] = [];
  return {
    name: 'pokenow-site-pages',
    enforce: 'post',
    async buildStart() {
      events = await fetchEvents();
    },
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (!index || index.type !== 'asset' || typeof index.source !== 'string') return;

      const pages = renderSitePages({ template: index.source, siteUrl, events });
      for (const page of pages) {
        if (page.fileName === 'index.html') {
          index.source = page.source;
          continue;
        }
        this.emitFile({ type: 'asset', fileName: page.fileName, source: page.source });
      }
    },
  };
}
