/**
 * URL helpers for the static, multi-page site.
 *
 * Every hotspot gets its own page at `<base>/<id>` (built as `<id>.html`, which
 * GitHub Pages and most static hosts also serve without the extension).
 * Information pages are plain directories: `/hotspots`, `/guides`,
 * `/guides/<slug>`, `/methodology`, and so on.
 *
 * Links stay relative, so the same build works under /pokenow/ or a custom
 * domain. `resolveRoute` normalises both forms — with and without a deployment
 * prefix, with and without `.html` — into one `PageRoute`.
 */

import { HOTSPOTS } from '../data/hotspots';
import { getGuide } from '../data/guides';
import type { Hotspot, PageRoute } from '../types';

export const spotHref = (id: string): string => `./${id}`;
export const homeHref = './';

export const hotspotsHref = './hotspots';
export const eventsHref = './events';
export const timelineHref = './timeline';
export const communitiesHref = './communities';
export const guidesHref = './guides';
export const guideHref = (slug: string): string => `./guides/${slug}`;
export const methodologyHref = './methodology';
export const aboutHref = './about';
export const contactHref = './contact';
export const privacyHref = './privacy.html';

/** Directory-style pages that exist at the site root. */
const ROOT_PAGES = new Set<PageRoute['kind']>([
  'hotspots',
  'events',
  'timeline',
  'communities',
  'guides',
  'methodology',
  'about',
  'contact',
]);

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function rootPage(kind: string): PageRoute | null {
  if (!ROOT_PAGES.has(kind as PageRoute['kind'])) return null;
  // Every root page is a tag-only route; the cast is safe after the set check.
  return { kind } as PageRoute;
}

/** The hotspot whose page we're on, from the last path segment ("/pokenow/tokyo-harajuku(.html)"). */
export function currentSpot(pathname: string = window.location.pathname): Hotspot | null {
  const last = pathname.replace(/\/+$/, '').split('/').pop() ?? '';
  const id = decodeURIComponent(last).replace(/\.html$/, '');
  return HOTSPOTS.find((h) => h.id === id) ?? null;
}

/**
 * Resolve any site path to a `PageRoute`.
 *
 * Handles root paths (`/guides/find-next-raid-hour`), deployments under a
 * sub-path (`/pokenow/guides/find-next-raid-hour`), and the `.html` files the
 * build actually emits. Anything else is an honest `not-found` route, which
 * keeps unknown URLs on the real 404 page instead of silently redirecting.
 */
export function resolveRoute(pathname: string = window.location.pathname): PageRoute {
  const raw = pathname.split('#')[0].split('?')[0];
  const isDirectory = /\/$/.test(raw) || /\/index\.html$/.test(raw);
  const cleaned = raw.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  const parts = cleaned.split('/').filter(Boolean).map(safeDecode);

  if (parts.length === 0) return { kind: 'home' };

  const last = parts[parts.length - 1];

  // `/guides/<slug>` (optionally under a deployment prefix).
  const guidesAt = parts.lastIndexOf('guides');
  if (guidesAt !== -1 && guidesAt === parts.length - 2) {
    return getGuide(last) ? { kind: 'guides', slug: last } : { kind: 'not-found', pathname: raw };
  }

  const page = rootPage(last);
  if (page) return page;

  const spot = HOTSPOTS.find((h) => h.id === last);
  if (spot) return { kind: 'spot', spot };

  // A bare deployment directory such as `/pokenow/`: the project is served from
  // it, so it is the home page. A nested unknown directory stays a 404.
  if (isDirectory && parts.length === 1) return { kind: 'home' };

  return { kind: 'not-found', pathname: raw };
}
