import { describe, expect, it } from 'vitest';
import {
  aboutHref,
  communitiesHref,
  contactHref,
  currentSpot,
  eventsHref,
  guideHref,
  guidesHref,
  homeHref,
  hotspotsHref,
  methodologyHref,
  privacyHref,
  resolveRoute,
  spotHref,
  timelineHref,
} from './routes';

describe('route href helpers', () => {
  it('keeps the original hotspot helpers', () => {
    expect(homeHref).toBe('./');
    expect(spotHref('tokyo-harajuku')).toBe('./tokyo-harajuku');
  });

  it('links information pages relatively', () => {
    expect(hotspotsHref).toBe('./hotspots');
    expect(eventsHref).toBe('./events');
    expect(timelineHref).toBe('./timeline');
    expect(communitiesHref).toBe('./communities');
    expect(guidesHref).toBe('./guides');
    expect(guideHref('how-pokenow-recommends')).toBe('./guides/how-pokenow-recommends');
    expect(methodologyHref).toBe('./methodology');
    expect(aboutHref).toBe('./about');
    expect(contactHref).toBe('./contact');
    expect(privacyHref).toBe('./privacy.html');
  });
});

describe('resolveRoute', () => {
  const route = (path: string) => resolveRoute(path);

  it('resolves the home page in every deployment form', () => {
    expect(route('/')).toEqual({ kind: 'home' });
    expect(route('/index.html')).toEqual({ kind: 'home' });
    expect(route('/pokenow/')).toEqual({ kind: 'home' });
    expect(route('/pokenow/index.html')).toEqual({ kind: 'home' });
  });

  it('resolves root information pages with and without .html', () => {
    expect(route('/hotspots')).toEqual({ kind: 'hotspots' });
    expect(route('/hotspots.html')).toEqual({ kind: 'hotspots' });
    expect(route('/events')).toEqual({ kind: 'events' });
    expect(route('/events.html')).toEqual({ kind: 'events' });
    expect(route('/timeline')).toEqual({ kind: 'timeline' });
    expect(route('/communities.html')).toEqual({ kind: 'communities' });
    expect(route('/guides')).toEqual({ kind: 'guides' });
    expect(route('/methodology')).toEqual({ kind: 'methodology' });
    expect(route('/about.html')).toEqual({ kind: 'about' });
    expect(route('/contact')).toEqual({ kind: 'contact' });
  });

  it('resolves guide articles at the root and under a deployment prefix', () => {
    expect(route('/guides/find-next-raid-hour')).toEqual({ kind: 'guides', slug: 'find-next-raid-hour' });
    expect(route('/guides/find-next-raid-hour.html')).toEqual({ kind: 'guides', slug: 'find-next-raid-hour' });
    expect(route('/pokenow/guides/find-next-raid-hour')).toEqual({ kind: 'guides', slug: 'find-next-raid-hour' });
    expect(route('/pokenow/guides/find-next-raid-hour.html')).toEqual({
      kind: 'guides',
      slug: 'find-next-raid-hour',
    });
  });

  it('resolves hotspot pages, with an optional deployment prefix', () => {
    const spot = route('/tokyo-harajuku');
    expect(spot.kind).toBe('spot');
    if (spot.kind === 'spot') expect(spot.spot.id).toBe('tokyo-harajuku');

    const html = route('/pokenow/tokyo-harajuku.html');
    expect(html.kind).toBe('spot');
    if (html.kind === 'spot') expect(html.spot.city).toBe('Tokyo');
  });

  it('resolves prefixed information pages', () => {
    expect(route('/pokenow/about.html')).toEqual({ kind: 'about' });
    expect(route('/pokenow/hotspots.html')).toEqual({ kind: 'hotspots' });
    expect(route('/pokenow/guides.html')).toEqual({ kind: 'guides' });
  });

  it('keeps unknown paths as honest not-found routes', () => {
    expect(route('/unknown-xyz')).toEqual({ kind: 'not-found', pathname: '/unknown-xyz' });
    expect(route('/guides/not-a-real-guide')).toEqual({
      kind: 'not-found',
      pathname: '/guides/not-a-real-guide',
    });
    expect(route('/old/spot/path/')).toEqual({ kind: 'not-found', pathname: '/old/spot/path/' });
  });

  it('ignores query strings and hash fragments', () => {
    expect(route('/about?utm=1#top')).toEqual({ kind: 'about' });
    expect(route('/guides/global-event-time-zones#sources')).toEqual({
      kind: 'guides',
      slug: 'global-event-time-zones',
    });
  });
});

describe('currentSpot', () => {
  it('finds the hotspot from the last segment', () => {
    expect(currentSpot('/pokenow/tokyo-harajuku')?.id).toBe('tokyo-harajuku');
    expect(currentSpot('/tokyo-harajuku.html')?.id).toBe('tokyo-harajuku');
    expect(currentSpot('/pokenow/')).toBeNull();
  });
});

describe('Korean /ko/ paths', () => {
  it('resolve to the same routes as their English originals', () => {
    expect(resolveRoute('/ko/')).toEqual({ kind: 'home' });
    expect(resolveRoute('/ko/index.html')).toEqual({ kind: 'home' });
    expect(resolveRoute('/ko/hotspots')).toEqual({ kind: 'hotspots' });
    expect(resolveRoute('/ko/guides')).toEqual({ kind: 'guides' });
    expect(resolveRoute('/ko/guides/find-next-raid-hour')).toEqual({ kind: 'guides', slug: 'find-next-raid-hour' });
    const spot = resolveRoute('/ko/seoul-city-hall.html');
    expect(spot.kind).toBe('spot');
    if (spot.kind === 'spot') expect(spot.spot.id).toBe('seoul-city-hall');
  });
});
