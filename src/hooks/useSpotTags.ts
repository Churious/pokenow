import { useCallback, useEffect, useState } from 'react';
import { CONFIG } from '../config';
import {
  canVoteLocally,
  markVotedLocally,
  MIN_REPORT_SAMPLES,
  pruneSpotTags,
  tagsEndpointFrom,
  type SpotTagEntry,
  type SpotTagKind,
  type SpotTagsMap,
  type SpotVoteFn,
  type SpotVoteOutcome,
} from '../lib/tags';

/** 'disabled' = no Worker configured (VITE_REPORT_URL unset), so tags are off. */
export type SpotTagsStatus = 'idle' | 'ready' | 'error' | 'disabled';

interface TagResponse {
  tags?: SpotTagsMap;
  ttlSeconds?: number;
  minSampleSize?: number;
}

interface VoteResponse {
  entry?: SpotTagEntry;
}

/**
 * Live spot tags from the report Worker. Counts are only ever what the Worker
 * reports: no seeded or optimistic numbers, so a rejected vote never shows up
 * as community activity.
 */
export function useSpotTags() {
  const endpoint = tagsEndpointFrom(CONFIG.report.url);
  const [tags, setTags] = useState<SpotTagsMap>({});
  const [status, setStatus] = useState<SpotTagsStatus>(endpoint ? 'idle' : 'disabled');
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);
  const [minSampleSize, setMinSampleSize] = useState(MIN_REPORT_SAMPLES);

  const load = useCallback(async () => {
    if (!endpoint) return;
    try {
      const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        // Keep the last good counts; just mark the feed as unavailable.
        setStatus('error');
        return;
      }
      const data = (await res.json()) as TagResponse;
      const now = Date.now();
      setTags(pruneSpotTags(data?.tags ?? {}, now));
      const sample = Number(data?.minSampleSize);
      setMinSampleSize(Number.isFinite(sample) && sample > 0 ? sample : MIN_REPORT_SAMPLES);
      setLastFetchedAt(now);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [endpoint]);

  useEffect(() => {
    if (!endpoint) {
      setStatus('disabled');
      return;
    }
    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(timer);
  }, [endpoint, load]);

  const vote = useCallback(
    async (spotId: string, tag: SpotTagKind): Promise<SpotVoteOutcome> => {
      if (!endpoint) return 'disabled';
      if (!canVoteLocally(spotId, tag)) return 'cooldown';

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ spotId, tag }),
        });
        if (res.status === 429) {
          // The Worker already counted this visitor (or hit the burst cap): leave counts alone.
          markVotedLocally(spotId, tag);
          return 'cooldown';
        }
        if (!res.ok) return 'error';

        const data = (await res.json().catch(() => null)) as VoteResponse | null;
        markVotedLocally(spotId, tag);
        if (data?.entry && Number.isFinite(data.entry.count) && Number.isFinite(data.entry.updatedAt)) {
          const entry = data.entry;
          setTags((prev) => pruneSpotTags({ ...prev, [spotId]: { ...(prev[spotId] ?? {}), [tag]: entry } }));
        }
        setStatus('ready');
        return 'voted';
      } catch {
        return 'error';
      }
    },
    [endpoint],
  );

  // BestSpot / SpotRow predate the 'error' and 'disabled' outcomes. They only use the
  // two-value signature; the wider value is still returned at runtime for SpotTagBar.
  const voteForExistingProps = vote as SpotVoteFn;

  return { tags, status, lastFetchedAt, minSampleSize, vote: voteForExistingProps };
}
