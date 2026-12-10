import { describe, expect, it } from 'vitest';
import { GUIDES } from './guides';
import { HOTSPOT_CONTENT } from './hotspotContent';
import { KO_GUIDES } from './contentLocales/ko-guides';
import { KO_HOTSPOT_CONTENT, KO_SPOT_NOTES } from './contentLocales/ko-hotspots';

const HAS_HANGUL = /[\uAC00-\uD7A3]/;

describe('Korean localized editorial content', () => {
  it('covers all 5 guides with matching slugs, metadata, and source URLs', () => {
    expect(KO_GUIDES.map((g) => g.slug)).toEqual(GUIDES.map((g) => g.slug));
    for (let i = 0; i < GUIDES.length; i++) {
      const en = GUIDES[i];
      const ko = KO_GUIDES[i];
      expect(ko.readingMinutes).toBe(en.readingMinutes);
      expect(ko.lastVerified).toBe(en.lastVerified);
      expect(ko.title).toMatch(HAS_HANGUL);
      expect(ko.summary).toMatch(HAS_HANGUL);
      expect(ko.sections.length).toBe(en.sections.length);
      for (let s = 0; s < en.sections.length; s++) {
        expect(ko.sections[s].heading).toMatch(HAS_HANGUL);
        expect(ko.sections[s].paragraphs.length).toBe(en.sections[s].paragraphs.length);
        for (const p of ko.sections[s].paragraphs) expect(p).toMatch(HAS_HANGUL);
        expect(ko.sections[s].bullets?.length ?? 0).toBe(en.sections[s].bullets?.length ?? 0);
      }
      expect(ko.sources.map((src) => ({ url: src.url, kind: src.kind }))).toEqual(
        en.sources.map((src) => ({ url: src.url, kind: src.kind })),
      );
    }
  });

  it('covers all 19 hotspot editorial profiles with matching IDs, indexable flags, and source URLs', () => {
    expect(Object.keys(KO_HOTSPOT_CONTENT).sort()).toEqual(Object.keys(HOTSPOT_CONTENT).sort());
    for (const [id, en] of Object.entries(HOTSPOT_CONTENT)) {
      const ko = KO_HOTSPOT_CONTENT[id];
      expect(ko).toBeDefined();
      expect(ko.hotspotId).toBe(en.hotspotId);
      expect(ko.indexable).toBe(en.indexable);
      expect(ko.lastVerified).toBe(en.lastVerified);
      expect(ko.overview).toMatch(HAS_HANGUL);
      if (en.selectionReason) expect(ko.selectionReason).toMatch(HAS_HANGUL);
      if (en.nearbyComparison) expect(ko.nearbyComparison).toMatch(HAS_HANGUL);
      if (en.limitationsNote) expect(ko.limitationsNote).toMatch(HAS_HANGUL);
      expect(ko.sources.map((src) => ({ url: src.url, kind: src.kind }))).toEqual(
        en.sources.map((src) => ({ url: src.url, kind: src.kind })),
      );
    }
    expect(KO_SPOT_NOTES['rose-bowl']).toMatch(HAS_HANGUL);
    expect(KO_SPOT_NOTES['seville-setas']).toMatch(HAS_HANGUL);
  });
});
