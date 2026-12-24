import { describe, expect, it } from 'vitest';
import { HOTSPOTS } from '../src/data/hotspots.ts';
import { GUIDES } from '../src/data/guides.ts';
import { KO_HOTSPOT_CONTENT } from '../src/data/contentLocales/ko-hotspots.ts';
import { KO_GUIDES } from '../src/data/contentLocales/ko-guides.ts';
import { renderSitePages, stripAdsense, type SitePage } from './site-pages.ts';

/**
 * A trimmed copy of the built index.html, including the AdSense tags the real
 * build adds when VITE_ADSENSE_CLIENT is set, so the 404 stripping is tested
 * against realistic input.
 */
const TEMPLATE = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="description" content="old description" />
    <title>Old title</title>
    <meta name="google-adsense-account" content="ca-pub-1234567890123456" />
    <script id="adsbygoogle-js" async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456"></script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./assets/index.js"></script>
  </body>
</html>`;

const SITE = 'https://example.com/pokenow/';

function generate(): SitePage[] {
  return renderSitePages({ template: TEMPLATE, siteUrl: SITE, hasOgImage: () => false });
}

function page(pages: SitePage[], fileName: string): SitePage {
  const found = pages.find((entry) => entry.fileName === fileName);
  if (!found) throw new Error(`missing generated page: ${fileName}`);
  return found;
}

const NON_INDEXABLE = ['chancay', 'larissa', 'izmir-bornova'];

describe('static site pages', () => {
  it('emits every route, including nested guide pages', () => {
    const pages = generate();
    const names = pages.map((entry) => entry.fileName);

    expect(names).toContain('index.html');
    for (const name of [
      'hotspots.html',
      'events.html',
      'timeline.html',
      'communities.html',
      'guides.html',
      'methodology.html',
      'about.html',
      'contact.html',
      '404.html',
      'sitemap.xml',
      'robots.txt',
    ]) {
      expect(names).toContain(name);
    }

    for (const hotspot of HOTSPOTS) expect(names).toContain(`${hotspot.id}.html`);
    for (const guide of GUIDES) expect(names).toContain(`guides/${guide.slug}.html`);
  });

  it('never hides the pre-render HTML with visibility tricks', () => {
    for (const entry of generate()) {
      if (!entry.fileName.endsWith('.html')) continue;
      expect(entry.source).not.toContain('visibility:hidden');
      expect(entry.source).not.toContain('prerender');
    }
  });

  it('ships visible, navigable content inside #root on every page', () => {
    const pages = generate();
    for (const entry of pages) {
      if (!entry.fileName.endsWith('.html')) continue;
      expect(entry.source).toContain('<div id="root"><div class="pokenow-static">');
      const korean = entry.fileName.startsWith('ko/');
      expect(entry.source).toContain(`<nav class="site" aria-label="${korean ? '사이트' : 'Site'}">`);
      const hrefs = korean
        ? ['./ko/', './ko/hotspots', './ko/guides', './events', './methodology', './']
        : ['./hotspots', './events', './guides', './methodology', './about', './contact'];
      for (const href of hrefs) {
        expect(entry.source).toContain(`href="${href}"`);
      }
      expect(entry.source).toContain('<h1>');
    }
  });

  it('gives the home page its own title, canonical, site schema and substantive copy', () => {
    const home = page(generate(), 'index.html');
    expect(home.source).toMatch(/<title>PokeNow — Pokémon GO Raid Hotspots &amp; Live Raid Hour Times<\/title>/);
    expect(home.source).toContain(`<link rel="canonical" href="${SITE}" />`);
    expect(home.source).toContain('"@type":"WebSite"');
    expect(home.source).toContain('"@type":"WebApplication"');
    expect(home.source).toContain('How the pick works');
    expect(home.source).not.toContain('noindex');
  });

  it('publishes full guide articles one level deep with a root-relative base', () => {
    const guide = GUIDES.find((entry) => entry.slug === 'how-pokenow-recommends');
    if (!guide) throw new Error('fixture guide missing');
    const html = page(generate(), `guides/${guide.slug}.html`).source;

    expect(html).toContain('<base href="../" />');
    expect(html).toContain(`<link rel="canonical" href="${SITE}guides/${guide.slug}" />`);
    expect(html).toContain('"@type":"Article"');
    expect(html).toContain(guide.title);
    for (const section of guide.sections) expect(html).toContain(section.heading);
    expect(html).toContain(guide.sources[0].url);
    expect(html).toContain('Related guides');
  });

  it('publishes substantive hotspot pages with editorial notes and sources', () => {
    const html = page(generate(), 'pier-39.html').source;
    expect(html).toContain('Pier 39 is a waterfront pedestrian complex');
    expect(html).toContain('Getting there');
    expect(html).toContain('Playing here');
    expect(html).toContain('Last verified: 2026-12-09');
    expect(html).toContain('https://www.pier39.com/');
    expect(html).toContain('"@type":"Place"');
    expect(html).toContain(`<link rel="canonical" href="${SITE}pier-39" />`);
  });

  it('marks thin hotspot profiles noindex and keeps them out of structured data', () => {
    const pages = generate();
    for (const id of NON_INDEXABLE) {
      const html = page(pages, `${id}.html`).source;
      expect(html).toContain('<meta name="robots" content="noindex, follow" />');
      expect(html).not.toContain('"@type":"Place"');
      // Still reachable for existing users.
      expect(html).toContain('<h1>');
      expect(html).toContain('<nav class="site" aria-label="Site">');
    }
  });

  it('makes 404.html an honest, ad-free page without redirects', () => {
    const html = page(generate(), '404.html').source;
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).not.toContain('google-adsense-account');
    expect(html).not.toContain('adsbygoogle');
    expect(html).not.toContain('adsbygoogle-js');
    expect(html).not.toContain('history.replaceState');
    expect(html).not.toContain('rel="canonical"');
    expect(html).toContain('This page was not found');
    for (const href of ['./', './hotspots', './events', './guides']) {
      expect(html).toContain(`href="${href}"`);
    }
  });

  it('lists exactly the indexable pages in sitemap.xml', () => {
    const sitemap = page(generate(), 'sitemap.xml').source;
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

    const expected = [
      SITE,
      `${SITE}hotspots`,
      `${SITE}events`,
      `${SITE}timeline`,
      `${SITE}communities`,
      `${SITE}guides`,
      `${SITE}methodology`,
      `${SITE}about`,
      `${SITE}contact`,
      `${SITE}privacy.html`,
      ...GUIDES.map((guide) => `${SITE}guides/${guide.slug}`),
      ...HOTSPOTS.filter((hotspot) => !NON_INDEXABLE.includes(hotspot.id)).map((hotspot) => `${SITE}${hotspot.id}`),
      `${SITE}ko/`,
      `${SITE}ko/hotspots`,
      `${SITE}ko/guides`,
      ...KO_GUIDES.map((guide) => `${SITE}ko/guides/${guide.slug}`),
      ...HOTSPOTS.filter((hotspot) => KO_HOTSPOT_CONTENT[hotspot.id]?.indexable === true).map(
        (hotspot) => `${SITE}ko/${hotspot.id}`,
      ),
    ];

    expect(locs.sort()).toEqual([...expected].sort());
    for (const id of NON_INDEXABLE) expect(locs).not.toContain(`${SITE}${id}`);
    expect(locs).not.toContain(`${SITE}404`);
  });

  it('dates guides and hotspot profiles in the sitemap, and only those', () => {
    const sitemap = page(generate(), 'sitemap.xml').source;
    expect(sitemap).toContain(`<url><loc>${SITE}pier-39</loc><lastmod>2026-12-09</lastmod></url>`);
    expect(sitemap).toContain(`<url><loc>${SITE}guides/find-next-raid-hour</loc><lastmod>2026-12-09</lastmod></url>`);
    expect(sitemap).toContain(`<url><loc>${SITE}</loc></url>`);
    expect(sitemap).toContain(`<url><loc>${SITE}about</loc></url>`);
  });

  it('publishes Korean pages under /ko/ with lang, a root base and hreflang pairs', () => {
    const pages = generate();
    const home = page(pages, 'ko/index.html').source;
    expect(home).toContain('<html lang="ko"');
    expect(home).toContain('<base href="../" />');
    expect(home).toContain(`<link rel="canonical" href="${SITE}ko/" />`);
    expect(home).toContain(`<link rel="alternate" hreflang="ko" href="${SITE}ko/" />`);
    expect(home).toContain(`<link rel="alternate" hreflang="en" href="${SITE}" />`);
    expect(home).toContain(`<link rel="alternate" hreflang="x-default" href="${SITE}" />`);
    expect(home).toContain('<meta property="og:locale" content="ko_KR" />');
    expect(home).toContain('href="./ko/seoul-city-hall"');
    expect(home).not.toContain('noindex');

    const seoul = page(pages, 'ko/seoul-city-hall.html').source;
    expect(seoul).toContain('<title>서울 레이드 성지: City Hall area — 레이드 아워 시간 | PokeNow</title>');
    expect(seoul).toContain(KO_HOTSPOT_CONTENT['seoul-city-hall'].overview.slice(0, 40));
    expect(seoul).toContain('"@type":"Place"');
    expect(seoul).toContain('"inLanguage":"ko"');

    const guide = page(pages, 'ko/guides/find-next-raid-hour.html').source;
    expect(guide).toContain('<base href="../../" />');
    expect(guide).toContain(`<link rel="alternate" hreflang="en" href="${SITE}guides/find-next-raid-hour" />`);
    expect(guide).toContain(KO_GUIDES[0].title);

    // The English originals point back at their Korean versions.
    expect(page(pages, 'index.html').source).toContain(`<link rel="alternate" hreflang="ko" href="${SITE}ko/" />`);
    expect(page(pages, 'seoul-city-hall.html').source).toContain(
      `<link rel="alternate" hreflang="ko" href="${SITE}ko/seoul-city-hall" />`,
    );
    expect(page(pages, 'guides.html').source).toContain(`<link rel="alternate" hreflang="ko" href="${SITE}ko/guides" />`);
    // English pages keep lang="en"; pages without a Korean version get no hreflang.
    expect(page(pages, 'index.html').source).toContain('<html lang="en"');
    expect(page(pages, 'about.html').source).not.toContain('hreflang');
  });

  it('publishes no Korean page for a thin hotspot profile', () => {
    const names = generate().map((entry) => entry.fileName);
    for (const id of NON_INDEXABLE) {
      expect(names).not.toContain(`ko/${id}.html`);
      expect(page(generate(), `${id}.html`).source).not.toContain('hreflang');
    }
  });

  it('puts the build-time event schedule on /events and dates it in the sitemap', async () => {
    const { parseFeed } = await import('../src/lib/schedule.ts');
    const fixture = (await import('../src/lib/__fixtures__/scrapedduck-events.json')).default;
    const pages = renderSitePages({
      template: TEMPLATE,
      siteUrl: SITE,
      hasOgImage: () => false,
      events: parseFeed(fixture),
      now: new Date('2026-11-17T12:00:00Z'),
    });
    const events = page(pages, 'events.html').source;
    expect(events).toContain('Cresselia and Darkrai Raid Hour');
    expect(events).toContain('<title>Pokémon GO Raid Hour &amp; Spotlight Hour schedule this week | PokeNow</title>');
    expect(page(pages, 'sitemap.xml').source).toContain(`<url><loc>${SITE}events</loc><lastmod>2026-11-17</lastmod></url>`);
    // Without a feed the page keeps its generic text and no date.
    expect(page(generate(), 'events.html').source).not.toContain('Upcoming Raid Hours');
    expect(page(generate(), 'sitemap.xml').source).toContain(`<url><loc>${SITE}events</loc></url>`);
  });

  it('keeps robots.txt pointing at the sitemap', () => {
    const robots = page(generate(), 'robots.txt').source;
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain(`Sitemap: ${SITE}sitemap.xml`);
  });
});

describe('stripAdsense', () => {
  it('removes the account meta and loader script but leaves the rest', () => {
    const cleaned = stripAdsense(TEMPLATE);
    expect(cleaned).not.toContain('google-adsense-account');
    expect(cleaned).not.toContain('adsbygoogle-js');
    expect(cleaned).toContain('<div id="root"></div>');
  });
});
