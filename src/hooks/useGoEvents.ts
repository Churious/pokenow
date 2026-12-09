import { useEffect, useState } from 'react';
import { FEED_URL, parseFeed, type GoEvent } from '../lib/schedule';

/** Last good feed, so the schedule shows instantly on repeat visits and offline. */
const CACHE_KEY = 'pokenow:events';
/** Refetch when the cached copy is older than this. The feed itself updates a few times a day. */
const MAX_AGE_MS = 30 * 60 * 1000;
const TIMEOUT_MS = 8000;

interface Cached {
  at: number;
  events: GoEvent[];
}

function readCache(): Cached | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Cached;
    return typeof v?.at === 'number' && Array.isArray(v.events) ? v : null;
  } catch {
    return null;
  }
}

/**
 * `ready` means we have a usable list; `stale` says it is a cache and the latest
 * refresh failed (or has not run yet). An HTTP 200 with `[]` is a valid, fresh
 * answer ("the feed lists no events"), never a network error.
 */
export type FeedState =
  | { status: 'loading' }
  | { status: 'ready'; events: GoEvent[]; fetchedAt: number; stale: boolean; refreshFailed?: boolean }
  | { status: 'error'; errorMessage: string };

/**
 * The community event feed (see lib/schedule.ts). Fetched in the visitor's
 * browser from GitHub; nothing is sent besides the request itself.
 */
export function useGoEvents(): FeedState {
  const [state, setState] = useState<FeedState>(() => {
    const c = readCache();
    if (!c) return { status: 'loading' };
    return { status: 'ready', events: c.events, fetchedAt: c.at, stale: Date.now() - c.at >= MAX_AGE_MS };
  });

  useEffect(() => {
    const cached = readCache();
    const cachedIsFresh = cached !== null && Date.now() - cached.at < MAX_AGE_MS;
    if (cachedIsFresh) return;

    let cancelled = false;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    fetch(FEED_URL, { signal: ctrl.signal, cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<unknown>;
      })
      .then((raw: unknown) => {
        if (!Array.isArray(raw)) throw new Error('unexpected feed format');
        // parseFeed drops unknown event types; an empty array is still a valid answer.
        const events = parseFeed(raw);
        const at = Date.now();
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ at, events } satisfies Cached));
        } catch {
          /* storage full or blocked: still show this visit */
        }
        if (!cancelled) setState({ status: 'ready', events, fetchedAt: at, stale: false });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        // Keep a stale copy if there is one, but say so: never present it as fresh.
        if (cached) {
          setState({ status: 'ready', events: cached.events, fetchedAt: cached.at, stale: true, refreshFailed: true });
          return;
        }
        const message = ctrl.signal.aborted
          ? 'request timed out'
          : err instanceof Error
            ? err.message
            : 'unknown error';
        setState({ status: 'error', errorMessage: message });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      cancelled = true;
      clearTimeout(timer);
      ctrl.abort();
    };
  }, []);

  return state;
}
