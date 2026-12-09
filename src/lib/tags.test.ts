import { describe, expect, it } from 'vitest';
import {
  applyOptimisticTag,
  hasMinimumSample,
  latestTagTimestamp,
  MIN_REPORT_SAMPLES,
  pruneSpotTags,
  STALE_TAG_MS,
  TAG_TTL_MS,
  tagFreshness,
  tagsEndpointFrom,
} from './tags';

const now = 1_700_000_000_000;
const entry = (count: number, ageMs: number) => ({ count, updatedAt: now - ageMs });

describe('tags helpers', () => {
  it('derives /tags endpoint from /report URL', () => {
    expect(tagsEndpointFrom('https://pokenow-report.example.workers.dev/report')).toBe(
      'https://pokenow-report.example.workers.dev/tags',
    );
    expect(tagsEndpointFrom('')).toBe('');
  });

  it('increments active counts and resets expired counts (>1h)', () => {
    const initial = {
      'seoul-city-hall': {
        busy: { count: 2, updatedAt: now - 10_000 },
        weather: { count: 5, updatedAt: now - TAG_TTL_MS - 1000 },
      },
    };
    const next1 = applyOptimisticTag(initial, 'seoul-city-hall', 'busy', now);
    expect(next1['seoul-city-hall']?.busy?.count).toBe(3);

    const next2 = applyOptimisticTag(next1, 'seoul-city-hall', 'weather', now);
    expect(next2['seoul-city-hall']?.weather?.count).toBe(1);
  });

  it('keeps the sample threshold at 3 reports', () => {
    expect(MIN_REPORT_SAMPLES).toBe(3);
    expect(STALE_TAG_MS).toBe(30 * 60 * 1000);
  });
});

describe('tagFreshness', () => {
  it('treats <30 min as fresh, 30–60 min as aging and >=60 min as expired', () => {
    expect(tagFreshness(entry(3, 0), now)).toBe('fresh');
    expect(tagFreshness(entry(3, STALE_TAG_MS - 1), now)).toBe('fresh');
    expect(tagFreshness(entry(3, STALE_TAG_MS), now)).toBe('aging');
    expect(tagFreshness(entry(3, 35 * 60 * 1000), now)).toBe('aging');
    expect(tagFreshness(entry(3, TAG_TTL_MS - 1), now)).toBe('aging');
    expect(tagFreshness(entry(3, TAG_TTL_MS), now)).toBe('expired');
    expect(tagFreshness(entry(3, TAG_TTL_MS * 3), now)).toBe('expired');
  });

  it('reports none for missing or empty entries', () => {
    expect(tagFreshness(undefined, now)).toBe('none');
    expect(tagFreshness({ count: 0, updatedAt: now }, now)).toBe('none');
  });
});

describe('hasMinimumSample', () => {
  it('is false for 1–2 reports and true from 3', () => {
    expect(hasMinimumSample(undefined)).toBe(false);
    expect(hasMinimumSample(entry(1, 0), 3)).toBe(false);
    expect(hasMinimumSample(entry(2, 0), 3)).toBe(false);
    expect(hasMinimumSample(entry(3, 0), 3)).toBe(true);
    expect(hasMinimumSample(entry(4, 0), 3)).toBe(true);
    expect(hasMinimumSample(entry(2, 0), 2)).toBe(true);
  });
});

describe('pruneSpotTags', () => {
  it('drops expired entries and empty spots without mutating the input', () => {
    const input = {
      'seoul-city-hall': {
        busy: entry(2, 5 * 60 * 1000),
        weather: entry(4, TAG_TTL_MS + 1),
      },
      'pier-39': {
        busy: entry(1, TAG_TTL_MS + 5 * 60 * 1000),
        event: entry(3, 2 * 60 * 1000),
      },
      'rose-bowl': {
        busy: entry(0, 0),
      },
    };
    const out = pruneSpotTags(input, now);

    expect(out['seoul-city-hall']).toEqual({ busy: { count: 2, updatedAt: now - 5 * 60 * 1000 } });
    expect(out['pier-39']).toEqual({ event: { count: 3, updatedAt: now - 2 * 60 * 1000 } });
    expect(out['rose-bowl']).toBeUndefined();
    // The caller's map is untouched.
    expect(Object.keys(input['seoul-city-hall'])).toHaveLength(2);
  });

  it('returns an empty map for no data', () => {
    expect(pruneSpotTags({}, now)).toEqual({});
  });
});

describe('latestTagTimestamp', () => {
  it('returns the newest report time across kinds', () => {
    const entries = {
      busy: entry(2, 40 * 60 * 1000),
      weather: entry(1, 10 * 60 * 1000),
      event: entry(3, 25 * 60 * 1000),
    };
    expect(latestTagTimestamp(entries)).toBe(now - 10 * 60 * 1000);
  });

  it('ignores empty entries and missing maps', () => {
    expect(latestTagTimestamp(undefined)).toBeNull();
    expect(latestTagTimestamp({})).toBeNull();
    expect(latestTagTimestamp({ busy: entry(0, 0) })).toBeNull();
  });
});
