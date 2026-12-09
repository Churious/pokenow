import { describe, expect, it } from 'vitest';
import { HOTSPOTS } from './hotspots';
import { HOTSPOT_CONTENT, getHotspotContent } from './hotspotContent';
import type { HotspotEditorialContent } from '../types';

const BANNED_SOURCE_DOMAINS = ['itoolab', 'imyfone', 'mobikin', 'tuneskit', 'unictool', 'coolmuster'];
const NON_INDEXABLE = ['chancay', 'larissa', 'izmir-bornova'];
const VERIFIED = '2026-12-09';

/** Naive numeric claim guard: catches "12 Gyms", "40 players", "3 lobbies", etc. */
const FAKE_COUNT = /\b\d[\d,]*\s*(?:gyms?|pok[eé]stops?|players?|lobbies|lobby|spawns?|spawn rates?)\b/i;

/** First-person visit anecdotes are not verifiable and must not appear. */
const VISIT_ANECDOTE = /\b(?:i|we)\s+(?:visited|played|raided|caught|walked|went)\b|\b(?:my|our)\s+(?:visit|experience|trip)\b/i;

function allText(content: HotspotEditorialContent): string {
  return [
    content.overview,
    content.selectionReason ?? '',
    content.nearbyComparison ?? '',
    content.limitationsNote ?? '',
    ...(content.accessNotes ?? []),
    ...(content.transitNotes ?? []),
    ...(content.localPlayNotes ?? []),
    ...(content.eventNotes ?? []),
    ...(content.communityNotes ?? []),
  ].join('\n');
}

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

describe('hotspot editorial content', () => {
  it('covers every hotspot exactly once, with no orphan entries', () => {
    const ids = HOTSPOTS.map((h) => h.id).sort();
    const covered = Object.keys(HOTSPOT_CONTENT).sort();
    expect(covered).toEqual(ids);
  });

  it('marks only the three lower-documentation spots as non-indexable', () => {
    const nonIndexable = Object.values(HOTSPOT_CONTENT)
      .filter((content) => !content.indexable)
      .map((content) => content.hotspotId)
      .sort();
    expect(nonIndexable).toEqual([...NON_INDEXABLE].sort());
  });

  it('uses the verification date on every profile', () => {
    for (const content of Object.values(HOTSPOT_CONTENT)) expect(content.lastVerified).toBe(VERIFIED);
  });

  it('has unique, substantial overviews', () => {
    const overviews = Object.values(HOTSPOT_CONTENT).map((content) => content.overview);
    expect(new Set(overviews).size).toBe(overviews.length);
    for (const overview of overviews) expect(overview.length).toBeGreaterThan(120);
  });

  it.each(Object.entries(HOTSPOT_CONTENT))('%s has consistent, sourced editorial fields', (key, content) => {
    expect(content.hotspotId).toBe(key);
    expect(content.overview.trim().length).toBeGreaterThan(0);
    expect(content.selectionReason?.trim().length).toBeGreaterThan(0);
    expect(content.limitationsNote?.trim().length).toBeGreaterThan(0);
    expect(content.sources.length).toBeGreaterThanOrEqual(1);

    for (const source of content.sources) {
      expect(source.label.trim().length).toBeGreaterThan(0);
      assertValidSource(source.url);
    }
  });

  it.each(Object.entries(HOTSPOT_CONTENT))('%s avoids invented counts and visit anecdotes', (key, content) => {
    const text = allText(content);
    expect({ key, match: text.match(FAKE_COUNT)?.[0] ?? null }).toEqual({ key, match: null });
    expect({ key, match: text.match(VISIT_ANECDOTE)?.[0] ?? null }).toEqual({ key, match: null });
  });

  it('points every profile at the official Campfire app in its community notes', () => {
    for (const content of Object.values(HOTSPOT_CONTENT)) {
      expect(content.communityNotes?.join(' ')).toContain('Campfire');
    }
  });

  it('returns a profile by id and undefined for unknown ids', () => {
    expect(getHotspotContent('pier-39')?.hotspotId).toBe('pier-39');
    expect(getHotspotContent('not-a-real-spot')).toBeUndefined();
  });
});
