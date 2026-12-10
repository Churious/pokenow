/**
 * Lazy-loaded editorial content per locale.
 *
 * Canonical English (`src/data/guides.ts`, `src/data/hotspotContent.ts`) stays
 * the single source of truth for static pre-rendering (`scripts/site-pages.ts`)
 * and English visitors. When a visitor uses a locale that has curated long-form
 * translations (currently `ko`), the translated chunk is loaded on demand and
 * cached in memory so the main app bundle never grows.
 */

import { useEffect, useState } from 'react';
import type { GuideArticle, HotspotEditorialContent } from '../types';
import type { Locale } from '../i18n';
import { GUIDES, getGuide } from './guides';
import { HOTSPOT_CONTENT, getHotspotContent } from './hotspotContent';

type GuidesLoader = () => Promise<{ readonly guides: readonly GuideArticle[] }>;
type HotspotsLoader = () => Promise<{
  readonly content: Readonly<Record<string, HotspotEditorialContent>>;
  readonly spotNotes: Readonly<Record<string, string>>;
}>;

const GUIDE_LOADERS: Partial<Record<Locale, GuidesLoader>> = {
  ko: () => import('./contentLocales/ko-guides').then((m) => ({ guides: m.KO_GUIDES })),
};

const HOTSPOT_LOADERS: Partial<Record<Locale, HotspotsLoader>> = {
  ko: () =>
    import('./contentLocales/ko-hotspots').then((m) => ({
      content: m.KO_HOTSPOT_CONTENT,
      spotNotes: m.KO_SPOT_NOTES,
    })),
};

const guideCache = new Map<Locale, readonly GuideArticle[]>();
const hotspotCache = new Map<
  Locale,
  { content: Readonly<Record<string, HotspotEditorialContent>>; spotNotes: Readonly<Record<string, string>> }
>();

export function hasLocalizedEditorial(locale: Locale): boolean {
  return locale === 'en' || locale in GUIDE_LOADERS;
}

export function useLocalizedGuides(locale: Locale): {
  guides: readonly GuideArticle[];
  getBySlug: (slug: string) => GuideArticle | undefined;
  localized: boolean;
} {
  const [loaded, setLoaded] = useState<readonly GuideArticle[] | null>(() => guideCache.get(locale) ?? null);

  useEffect(() => {
    const loader = GUIDE_LOADERS[locale];
    if (!loader) {
      setLoaded(null);
      return;
    }
    const cached = guideCache.get(locale);
    if (cached) {
      setLoaded(cached);
      return;
    }
    let cancelled = false;
    void loader().then(({ guides }) => {
      guideCache.set(locale, guides);
      if (!cancelled) setLoaded(guides);
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const active = locale === 'en' ? GUIDES : (loaded ?? GUIDES);
  const localized = locale === 'en' || loaded !== null;

  return {
    guides: active,
    getBySlug: (slug: string) => active.find((g) => g.slug === slug) ?? getGuide(slug),
    localized,
  };
}

export function useLocalizedHotspotContent(locale: Locale): {
  getContent: (id: string) => HotspotEditorialContent | undefined;
  getSpotNote: (id: string, fallback?: string) => string | undefined;
  localized: boolean;
} {
  const [loaded, setLoaded] = useState<{
    content: Readonly<Record<string, HotspotEditorialContent>>;
    spotNotes: Readonly<Record<string, string>>;
  } | null>(() => hotspotCache.get(locale) ?? null);

  useEffect(() => {
    const loader = HOTSPOT_LOADERS[locale];
    if (!loader) {
      setLoaded(null);
      return;
    }
    const cached = hotspotCache.get(locale);
    if (cached) {
      setLoaded(cached);
      return;
    }
    let cancelled = false;
    void loader().then((bundle) => {
      hotspotCache.set(locale, bundle);
      if (!cancelled) setLoaded(bundle);
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const map = locale === 'en' ? HOTSPOT_CONTENT : (loaded?.content ?? HOTSPOT_CONTENT);
  const notes = locale === 'en' ? undefined : loaded?.spotNotes;
  const localized = locale === 'en' || loaded !== null;

  return {
    getContent: (id: string) => map[id] ?? getHotspotContent(id),
    getSpotNote: (id: string, fallback?: string) => (notes && id in notes ? notes[id] : fallback),
    localized,
  };
}
