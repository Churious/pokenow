import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hasActiveAdSlots, type AdsenseConfig } from '../config';

/**
 * Layout safety net for ads: a publisher id alone, or a slot for a placement the
 * operator has not enabled, must never count as "the site shows ads".
 */

const CLIENT = 'ca-pub-1234567890123456';

/** The shipped defaults: publisher id optional, top/anchor off, in-content units on. */
function ads(
  overrides: {
    client?: string;
    slots?: Partial<AdsenseConfig['slots']>;
    placements?: Partial<AdsenseConfig['placements']>;
  } = {},
): AdsenseConfig {
  return {
    client: overrides.client ?? '',
    slots: { top: '', inFeed: '', anchor: '', sidebar: '', ...overrides.slots },
    placements: { top: false, anchor: false, inFeed: true, sidebar: true, ...overrides.placements },
  };
}

describe('hasActiveAdSlots', () => {
  it('is false for the default configuration (no publisher id, no slots)', () => {
    expect(hasActiveAdSlots(ads())).toBe(false);
  });

  it('is false when only the publisher id is set (site verification builds)', () => {
    expect(hasActiveAdSlots(ads({ client: CLIENT }))).toBe(false);
  });

  it('is false when slots are configured but every placement is disabled', () => {
    expect(
      hasActiveAdSlots(
        ads({
          client: CLIENT,
          slots: { top: '1', inFeed: '2', anchor: '3', sidebar: '4' },
          placements: { top: false, anchor: false, inFeed: false, sidebar: false },
        }),
      ),
    ).toBe(false);
  });

  it('ignores the opt-in placements while their flags are off', () => {
    expect(hasActiveAdSlots(ads({ client: CLIENT, slots: { top: '111' } }))).toBe(false);
    expect(hasActiveAdSlots(ads({ client: CLIENT, slots: { anchor: '222' } }))).toBe(false);
  });

  it('counts an opted-in top or anchor slot', () => {
    expect(hasActiveAdSlots(ads({ client: CLIENT, slots: { top: '111' }, placements: { top: true } }))).toBe(true);
    expect(hasActiveAdSlots(ads({ client: CLIENT, slots: { anchor: '222' }, placements: { anchor: true } }))).toBe(true);
  });

  it('counts an in-content slot (in-feed or sidebar) by default', () => {
    expect(hasActiveAdSlots(ads({ client: CLIENT, slots: { inFeed: '333' } }))).toBe(true);
    expect(hasActiveAdSlots(ads({ client: CLIENT, slots: { sidebar: '444' } }))).toBe(true);
  });

  it('treats whitespace and disabled in-content placements as inactive', () => {
    expect(hasActiveAdSlots(ads({ client: CLIENT, slots: { inFeed: '   ' } }))).toBe(false);
    expect(
      hasActiveAdSlots(ads({ client: CLIENT, slots: { inFeed: '333', sidebar: '444' }, placements: { inFeed: false, sidebar: false } })),
    ).toBe(false);
    expect(hasActiveAdSlots(ads({ client: CLIENT, slots: { inFeed: '333' }, placements: { inFeed: false } }))).toBe(false);
  });

  it('needs both a publisher id and an enabled slot', () => {
    expect(hasActiveAdSlots(ads({ slots: { inFeed: '333' } }))).toBe(false);
  });
});

describe('privacy policy accuracy', () => {
  const html = readFileSync(new URL('../../privacy.html', import.meta.url), 'utf8');

  it('is dated and self-describing', () => {
    expect(html).toContain('Last updated December 9, 2026');
    expect(html).toContain('<meta\n      name="description"');
    expect(html).toContain('href="./favicon.svg"');
  });

  it('lists every browser storage key the app writes', () => {
    for (const key of [
      'pokenow:travel',
      'pokenow:favorites',
      'pokenow:lang',
      'pokenow:events',
      'pokenow:install-note',
      'pokenow:support-note',
      'pokenow:support-asked',
      'pokenow:tag-vote:*',
      'pokenow:anchor-dismissed',
    ]) {
      expect(html, `privacy.html must document ${key}`).toContain(key);
    }
    expect(html).toContain('localStorage');
    expect(html).toContain('sessionStorage');
  });

  it('lists the external services the site contacts', () => {
    expect(html).toContain('GitHub Pages');
    expect(html).toContain('raw.githubusercontent.com');
    expect(html).toContain('OpenStreetMap');
    expect(html).toContain('/tags');
    expect(html).toContain('SHA-256');
    expect(html).toContain('Turnstile');
    expect(html).toContain('Google-certified');
    expect(html).toContain('Cloudflare Web Analytics');
    expect(html).toContain('GoatCounter');
  });
});
