import { describe, expect, it } from 'vitest';
import { HOTSPOTS } from '../src/data/hotspots.ts';
import { GUIDES } from '../src/data/guides.ts';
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
      expect(entry.source).toContain('<nav class="site" aria-label="Site">');
      for (const href of ['./hotspots', './events', './guides', './methodology', './about', './contact']) {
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
    ];

    expect(locs.sort()).toEqual([...expected].sort());
    for (const id of NON_INDEXABLE) expect(locs).not.toContain(`${SITE}${id}`);
    expect(locs).not.toContain(`${SITE}404`);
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
