import { describe, expect, it } from 'vitest';
import { GUIDES, getGuide } from './guides';

const BANNED_SOURCE_DOMAINS = ['itoolab', 'imyfone', 'mobikin', 'tuneskit', 'unictool', 'coolmuster'];
const EXPECTED_SLUGS = [
  'find-next-raid-hour',
  'global-event-time-zones',
  'how-pokenow-recommends',
  'local-pokemon-go-communities',
  'planning-pokemon-go-events',
];

const FAKE_COUNT = /\b\d[\d,]*\s*(?:gyms?|pok[eé]stops?|players?|lobbies|lobby|spawns?|spawn rates?)\b/i;
const VISIT_ANECDOTE = /\b(?:i|we)\s+(?:visited|played|raided|caught|walked|went)\b|\b(?:my|our)\s+(?:visit|experience|trip)\b/i;

function assertValidSource(url: string) {
  expect(() => new URL(url)).not.toThrow();
  const parsed = new URL(url);
  expect(parsed.protocol).toBe('https:');
  expect(parsed.hostname).toContain('.');
  expect(parsed.username).toBe('');
  expect(parsed.password).toBe('');
  const host = parsed.hostname.toLowerCase();
  for (const banned of BANNED_SOURCE_DOMAINS) expect(host).not.toContain(banned);
}

function guideText(guide: (typeof GUIDES)[number]): string {
  return [
    guide.title,
    guide.summary,
    ...guide.sections.flatMap((section) => [section.heading, ...section.paragraphs, ...(section.bullets ?? [])]),
  ].join('\n');
}

describe('guide articles', () => {
  it('has the five expected, unique slugs', () => {
    expect(GUIDES.map((guide) => guide.slug).sort()).toEqual([...EXPECTED_SLUGS].sort());
    expect(new Set(GUIDES.map((guide) => guide.slug)).size).toBe(GUIDES.length);
  });

  it('has unique titles and summaries', () => {
    expect(new Set(GUIDES.map((guide) => guide.title)).size).toBe(GUIDES.length);
    expect(new Set(GUIDES.map((guide) => guide.summary)).size).toBe(GUIDES.length);
  });

  it.each(GUIDES.map((guide) => [guide.slug, guide] as const))('%s has substantial, complete structure', (_slug, guide) => {
    expect(guide.title.trim().length).toBeGreaterThan(0);
    expect(guide.summary.trim().length).toBeGreaterThan(0);
    expect(Number.isInteger(guide.readingMinutes)).toBe(true);
    expect(guide.readingMinutes).toBeGreaterThan(0);
    expect(guide.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(guide.sections.length).toBeGreaterThanOrEqual(3);

    for (const section of guide.sections) {
      expect(section.heading.trim().length).toBeGreaterThan(0);
      expect(section.paragraphs.length).toBeGreaterThanOrEqual(1);
      for (const paragraph of section.paragraphs) expect(paragraph.trim().length).toBeGreaterThan(40);
      for (const bullet of section.bullets ?? []) expect(bullet.trim().length).toBeGreaterThan(0);
    }
  });

  it.each(GUIDES.map((guide) => [guide.slug, guide] as const))('%s has valid https sources', (_slug, guide) => {
    expect(guide.sources.length).toBeGreaterThanOrEqual(1);
    for (const source of guide.sources) {
      expect(source.label.trim().length).toBeGreaterThan(0);
      assertValidSource(source.url);
    }
  });

  it.each(GUIDES.map((guide) => [guide.slug, guide] as const))('%s avoids invented counts and visit anecdotes', (_slug, guide) => {
    const text = guideText(guide);
    expect(text.match(FAKE_COUNT)?.[0] ?? null).toBeNull();
    expect(text.match(VISIT_ANECDOTE)?.[0] ?? null).toBeNull();
  });

  it('returns a guide by slug and undefined for unknown slugs', () => {
    expect(getGuide('find-next-raid-hour')?.slug).toBe('find-next-raid-hour');
    expect(getGuide('not-a-real-guide')).toBeUndefined();
  });
});
