import { describe, expect, it, vi } from 'vitest';
import worker, {
  ALLOWED_SPOT_IDS,
  buildIssue,
  fence,
  hashIp,
  MIN_TAG_SAMPLE_SIZE,
  TAG_TTL_SECONDS,
  titleSafe,
  VALID_TAGS,
} from './report-worker.js';
import { HOTSPOTS } from '../src/data/hotspots';

const translation = {
  type: 'translation',
  language: 'ko',
  page: 'https://pokenow.cc/#events',
  current: '내 시간대에서 진행 중',
  suggestion: '지금 진행 중',
};
const hotspot = {
  type: 'hotspot',
  city: 'Seoul',
  spot: 'Gwanghwamun Square',
  country: 'kr',
  region: 'Asia-Pacific',
  coords: '37.5720, 126.9769',
  source: 'https://www.openstreetmap.org/',
};

/** Minimal KV namespace stub that records exactly what the Worker writes. */
function makeKv() {
  const store = new Map();
  return {
    store,
    keys: () => [...store.keys()],
    values: () => [...store.values()],
    async get(key, type) {
      const raw = store.get(key);
      if (raw == null) return null;
      return type === 'json' ? JSON.parse(raw) : raw;
    },
    async put(key, value) {
      store.set(key, String(value));
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

describe('buildIssue', () => {
  it('builds a translation issue', () => {
    const i = buildIssue(translation);
    expect(i.labels).toEqual(['translation']);
    expect(i.title).toBe('[Translation] ko: 내 시간대에서 진행 중');
    expect(i.body).toContain('```text\n지금 진행 중\n```');
  });

  it('builds a hotspot issue with parsed coordinates', () => {
    const i = buildIssue(hotspot);
    expect(i.labels).toEqual(['hotspot-suggestion']);
    expect(i.body).toContain('`37.572, 126.9769`');
    expect(i.body).toContain('`KR`');
  });

  it('rejects bad input', () => {
    expect(buildIssue({ ...translation, language: 'xx' }).error).toBe('bad_language');
    expect(buildIssue({ ...translation, suggestion: '' }).error).toBe('missing_fields');
    expect(buildIssue({ ...translation, current: 'a'.repeat(1001) }).error).toBe('too_long');
    expect(buildIssue({ ...hotspot, coords: '91, 0' }).error).toBe('bad_coords');
    expect(buildIssue({ ...hotspot, coords: 'Seoul' }).error).toBe('bad_coords');
    expect(buildIssue({ ...hotspot, website: 'spam' }).error).toBe('bad_request');
    expect(buildIssue({ type: 'other' }).error).toBe('bad_type');
  });

  it('keeps visitor text inert', () => {
    expect(fence('```\n@everyone [x](http://evil)')).toBe("```text\n'''\n@everyone [x](http://evil)\n```");
    expect(titleSafe('hi @someone [link](x)\nnext')).toBe('hi @​someone link(x) next');
    const i = buildIssue({ ...translation, page: 'javascript:alert(1)' });
    expect(i.body).toContain('**Page:** -');
  });
});

describe('spot-error reports', () => {
  const broken = {
    type: 'spot-error',
    spotId: 'pier-39',
    category: 'coordinates',
    details: 'The pin sits in the water; the plaza entrance is at the north gate.',
  };

  it('builds a labelled issue with fenced text and the spot id', () => {
    const i = buildIssue({
      ...broken,
      source: 'https://example.org/pier-39',
      page: 'https://pokenow.cc/pier-39',
    });
    expect(i.labels).toEqual(['spot-error']);
    expect(i.title).toContain('[Spot error] pier-39');
    expect(i.body).toContain('**Spot id:** `pier-39`');
    expect(i.body).toContain('**Category:** `coordinates`');
    expect(i.body).toContain('```text\nThe pin sits in the water');
    expect(i.body).toContain('https://example.org/pier-39');
  });

  it('rejects unknown spots, bad categories and missing/oversized text', () => {
    expect(buildIssue({ ...broken, spotId: 'atlantis' }).error).toBe('unknown_spot');
    expect(buildIssue({ ...broken, category: 'vibes' }).error).toBe('bad_category');
    expect(buildIssue({ ...broken, details: '   ' }).error).toBe('missing_fields');
    expect(buildIssue({ ...broken, details: 'a'.repeat(1001) }).error).toBe('too_long');
    expect(buildIssue({ ...broken, source: 'a'.repeat(501) }).error).toBe('too_long');
    expect(buildIssue({ ...broken, website: 'spam' }).error).toBe('bad_request');
  });

  it('neutralises hostile text and unsafe page URLs', () => {
    const i = buildIssue({ ...broken, details: '```\n@everyone [x](http://evil)', page: 'javascript:alert(1)' });
    expect(i.body).toContain("'''");
    expect(i.body).toContain('**Page:** -');
  });
});

describe('worker fetch', () => {
  const env = { ALLOWED_ORIGINS: 'https://pokenow.cc', GITHUB_REPO: 'o/r', ISSUE_TOKEN: 't', TURNSTILE_SECRET: 's' };
  const req = (body, origin = 'https://pokenow.cc') =>
    new Request('https://w.example/report', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('refuses other origins and failed captchas', async () => {
    expect((await worker.fetch(req(translation, 'https://evil.example'), env)).status).toBe(403);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ success: false }))));
    const r = await worker.fetch(req({ ...translation, turnstileToken: 'x' }), env);
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ error: 'captcha' });
    vi.unstubAllGlobals();
  });

  it('creates the issue when everything checks out', async () => {
    const calls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        calls.push([String(url), init]);
        return String(url).includes('turnstile')
          ? new Response(JSON.stringify({ success: true }))
          : new Response('{}', { status: 201 });
      }),
    );
    const r = await worker.fetch(req({ ...hotspot, turnstileToken: 'x' }), env);
    expect(r.status).toBe(201);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('https://pokenow.cc');
    const gh = calls.find(([u]) => u.includes('api.github.com'));
    expect(gh[0]).toBe('https://api.github.com/repos/o/r/issues');
    expect(JSON.parse(gh[1].body).labels).toEqual(['hotspot-suggestion']);
    vi.unstubAllGlobals();
  });

  it('answers with CORS headers even when something throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('dns'); }));
    const r = await worker.fetch(req({ ...translation, turnstileToken: 'x' }), env);
    expect(r.status).toBe(500);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('https://pokenow.cc');
    expect(await r.json()).toEqual({ error: 'server' });
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
});

describe('community listings', () => {
  const community = {
    type: 'community',
    name: 'Seoul Raiders',
    platform: 'Discord',
    url: 'https://discord.gg/abc',
    hotspots: 'Seoul, City Hall',
    languages: 'Korean',
    ruleNoCheat: 'on',
    ruleAdmin: 'on',
  };
  it('builds an issue the review script can read', () => {
    const i = buildIssue(community);
    expect(i.labels).toEqual(['community-listing']);
    expect(i.title).toBe('[Community] Seoul Raiders');
    expect(i.body).toContain('### Platform\n\nDiscord');
    expect(i.body).toContain('### One-line description (optional)\n\n_No response_');
  });
  it('rejects unticked rules, unknown platforms and non-https links', () => {
    expect(buildIssue({ ...community, ruleAdmin: '' }).error).toBe('missing_fields');
    expect(buildIssue({ ...community, platform: 'Skype' }).error).toBe('bad_request');
    expect(buildIssue({ ...community, url: 'http://discord.gg/abc' }).error).toBe('bad_url');
    expect(buildIssue({ ...community, url: 'not a link' }).error).toBe('bad_url');
  });
});

describe('live spot tags', () => {
  const env = () => ({ ALLOWED_ORIGINS: 'https://pokenow.cc', RATE_LIMIT_SALT: 'test-salt', SPOT_TAGS: makeKv() });
  const tagReq = (method, body, ip = '1.2.3.4') =>
    new Request('https://w.example/tags', {
      method,
      headers: {
        Origin: 'https://pokenow.cc',
        'CF-Connecting-IP': ip,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

  it('keeps ALLOWED_SPOT_IDS exactly in sync with the dataset', () => {
    const ids = HOTSPOTS.map((h) => h.id);
    expect(ALLOWED_SPOT_IDS.size).toBe(19);
    expect([...ALLOWED_SPOT_IDS].sort()).toEqual([...ids].sort());
    for (const id of ids) expect(ALLOWED_SPOT_IDS.has(id)).toBe(true);
  });

  it('only accepts the known tag kinds (busy, weather, event)', () => {
    expect([...VALID_TAGS].sort()).toEqual(['busy', 'event', 'weather']);
  });

  it('rejects unknown spot ids with 400', async () => {
    const r = await worker.fetch(tagReq('POST', { spotId: 'atlantis', tag: 'busy' }), env());
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: 'unknown_spot' });
  });

  it('rejects a tag body over 4096 bytes with 413', async () => {
    const big = { spotId: 'pier-39', tag: 'busy', pad: 'x'.repeat(5000) };
    const r = await worker.fetch(tagReq('POST', big), env());
    expect(r.status).toBe(413);
    expect(await r.json()).toEqual({ error: 'too_long' });
  });

  it('records valid votes with a 15-minute per-spot cooldown', async () => {
    const e = env();
    const ok1 = await worker.fetch(tagReq('POST', { spotId: 'tokyo-harajuku', tag: 'busy' }, '10.0.0.1'), e);
    expect(ok1.status).toBe(200);
    expect((await ok1.json()).entry.count).toBe(1);

    const repeat = await worker.fetch(tagReq('POST', { spotId: 'tokyo-harajuku', tag: 'busy' }, '10.0.0.1'), e);
    expect(repeat.status).toBe(429);
    expect(await repeat.json()).toEqual({ error: 'cooldown' });

    const getRes = await worker.fetch(tagReq('GET'), e);
    expect(getRes.status).toBe(200);
    const all = await getRes.json();
    expect(all.tags['tokyo-harajuku'].busy.count).toBe(1);
  });

  it('accepts the event tag and returns TTL + sample-size metadata', async () => {
    const e = env();
    const r = await worker.fetch(tagReq('POST', { spotId: 'auckland-aotea-square', tag: 'event' }, '198.51.100.7'), e);
    expect(r.status).toBe(200);
    expect((await r.json()).entry.count).toBe(1);

    const data = await (await worker.fetch(tagReq('GET'), e)).json();
    expect(data.ttlSeconds).toBe(TAG_TTL_SECONDS);
    expect(data.minSampleSize).toBe(MIN_TAG_SAMPLE_SIZE);
    expect(data.minSampleSize).toBe(3);
    expect(data.tags['auckland-aotea-square'].event).toMatchObject({ count: 1 });
  });

  it('never stores or logs the raw visitor IP', async () => {
    const ip = '203.0.113.42';
    const e = env();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const r = await worker.fetch(tagReq('POST', { spotId: 'rose-bowl', tag: 'weather' }, ip), e);
    expect(r.status).toBe(200);

    expect(e.SPOT_TAGS.keys().some((key) => key.includes(ip))).toBe(false);
    expect(e.SPOT_TAGS.values().some((value) => value.includes(ip))).toBe(false);
    const voteKey = e.SPOT_TAGS.keys().find((key) => key.startsWith('vote:'));
    expect(voteKey).toMatch(/^vote:[0-9a-f]{24}:rose-bowl:weather$/);
    expect(voteKey.split(':')[1]).toBe(await hashIp(ip, 'test-salt'));
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining(ip));
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining(ip));

    log.mockRestore();
    warn.mockRestore();
  });

  it('hashes IPs per UTC day and never returns the address itself', async () => {
    const dayOne = await hashIp('1.2.3.4', 'salt', Date.UTC(2026, 11, 9, 1));
    const dayTwo = await hashIp('1.2.3.4', 'salt', Date.UTC(2026, 11, 10, 1));
    expect(dayOne).toMatch(/^[0-9a-f]{24}$/);
    expect(dayOne).not.toBe(dayTwo);
    expect(dayOne).not.toContain('1.2.3.4');
    // The fallback salt still produces a stable-length hash.
    expect(await hashIp('1.2.3.4', undefined, Date.UTC(2026, 11, 9, 1))).toMatch(/^[0-9a-f]{24}$/);
  });

  it('caps cross-spot bursts from the same hashed IP at 12 per window', async () => {
    const e = env();
    const ip = '198.51.100.99';
    const combos = [];
    for (const spotId of ALLOWED_SPOT_IDS) for (const tag of VALID_TAGS) combos.push([spotId, tag]);

    let limited = 0;
    for (const [spotId, tag] of combos.slice(0, 13)) {
      const r = await worker.fetch(tagReq('POST', { spotId, tag }, ip), e);
      if (r.status === 429) {
        expect(await r.json()).toEqual({ error: 'rate_limited' });
        limited += 1;
      } else {
        expect(r.status).toBe(200);
      }
    }
    expect(limited).toBe(1);

    // Another visitor is unaffected.
    const other = await worker.fetch(tagReq('POST', { spotId: 'pier-39', tag: 'busy' }, '198.51.100.100'), e);
    expect(other.status).toBe(200);
  });
});
