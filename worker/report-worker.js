/**
 * PokeNow report Worker (Cloudflare Workers, module syntax, no build step).
 *
 * Lets visitors without a GitHub account send a translation problem, a hotspot
 * suggestion, a community listing request or a spot-error report from the site. Each report becomes a
 * GitHub issue in the PokeNow repository, so the maintainer reviews everything in one place.
 *
 *   browser form ──POST /report──▶ this Worker ──▶ Turnstile check ──▶ GitHub issue
 *
 * It also counts anonymous live "spot tags" (busy / weather / event) for
 * one hour, with IP rate limiting that never stores a raw address:
 *
 *   browser ──POST /tags──▶ this Worker ──▶ SHA-256(IP + UTC date + salt)[0..24] in KV
 *
 * Settings (Workers → your worker → Settings → Variables and Secrets):
 *   ISSUE_TOKEN       secret  fine-grained token: this repo only, "Issues: Read and write"
 *   TURNSTILE_SECRET  secret  Turnstile secret key for the site
 *   RATE_LIMIT_SALT   secret  optional salt for the tag rate-limit hashes (recommended)
 *   GITHUB_REPO       text    e.g. "Churious/pokenow"
 *   ALLOWED_ORIGINS   text    comma-separated, e.g. "https://pokenow.cc"
 *
 * Safety: requests must come from an allowed origin, pass Turnstile, and fit
 * the field limits below. Visitor text is put inside fenced code blocks so it
 * can't @mention people or inject links/markup into the issue.
 * See worker/README.md for setup.
 */

export const LIMITS = { short: 120, long: 1000 };

const LOCALES = ['en', 'fr', 'de', 'it', 'es', 'es-419', 'pt-BR', 'tr', 'id', 'ko', 'ja', 'zh-TW', 'th', 'hi'];
const REGIONS = ['Asia-Pacific', 'Europe & Middle East', 'Americas'];
/** Same options as .github/ISSUE_TEMPLATE/community.yml. */
export const PLATFORMS = ['Discord', 'KakaoTalk Open Chat', 'LINE', 'Telegram', 'WhatsApp', 'Other'];

/**
 * Exact ids from `src/data/hotspots.ts`. The Worker has no build step, so this
 * list is duplicated; `report-worker.test.js` fails when it drifts from HOTSPOTS.
 * Unknown ids are rejected, so a typo can't create a tag bucket no spot page reads.
 */
export const ALLOWED_SPOT_IDS = new Set([
  'pier-39',
  'rose-bowl',
  'new-york-midtown',
  'chancay',
  'sao-paulo-consolacao',
  'seville-setas',
  'zaragoza',
  'budapest',
  'larissa',
  'izmir-bornova',
  'dubai-marina',
  'singapore-marina-bay',
  'taipei-main-station',
  'seoul-city-hall',
  'osaka-tennoji',
  'nagoya-tsurumai',
  'tokyo-harajuku',
  'sydney-circular-quay',
  'auckland-aotea-square',
]);

/** Tag kinds the site may submit. `busy` / `weather` stay for older clients. */
export const VALID_TAGS = new Set(['busy', 'weather', 'event']);

/** Spot-error categories (see the spot page report link). */
export const SPOT_ERROR_CATEGORIES = ['coordinates', 'access', 'hours', 'schedule', 'other'];
const SPOT_ERROR_LABELS = {
  coordinates: 'Wrong or outdated coordinates',
  access: 'Access restrictions',
  hours: 'Unavailable / wrong hours',
  schedule: 'Event schedule is wrong',
  other: 'Other factual error',
};

export const TAG_TTL_SECONDS = 3600; // 1 hour, same as TAG_TTL_MS in src/lib/tags.ts
export const MIN_TAG_SAMPLE_SIZE = 3; // below this the site labels reports "unverified"
const TAG_VOTE_COOLDOWN_SECONDS = 900; // 15 minutes per hashed IP + spot + tag
const TAG_BURST_LIMIT = 12; // tag votes per hashed IP per 15-minute window, all spots
const TAG_RATE_WINDOW_SECONDS = 900;
const TAGS_MAX_BODY_BYTES = 4096;
const RATE_LIMIT_SALT_FALLBACK = 'pokenow-tags-v1';
const TAGS_INDEX_KEY = 'spot-tags:v1';
const memTags = new Map();
const memVotes = new Map();
const memBurst = new Map();

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** Keeps visitor text inert inside a fenced block. */
export function fence(text) {
  const clean = String(text).replace(/\r\n?/g, '\n').replace(/```/g, "'''");
  return '```text\n' + (clean || '-') + '\n```';
}

/** One-line text for issue titles: no newlines, no @mentions, no markdown links. */
export function titleSafe(text, max = 60) {
  return String(text)
    .replace(/\s+/g, ' ')
    .replace(/@/g, '@​')
    .replace(/[[\]<>`]/g, '')
    .slice(0, max)
    .trim();
}

/**
 * Validates a report and turns it into a GitHub issue (title, body, labels).
 * Returns { error } with a short code when the input is not acceptable.
 */
export function buildIssue(input) {
  if (!input || typeof input !== 'object') return { error: 'bad_request' };
  // Honeypot: real visitors never see or fill this field.
  if (str(input.website)) return { error: 'bad_request' };

  const tooLong = (v, max) => v.length > max;

  if (input.type === 'translation') {
    const language = str(input.language);
    const page = str(input.page);
    const current = str(input.current);
    const suggestion = str(input.suggestion);
    const notes = str(input.notes);
    if (!LOCALES.includes(language)) return { error: 'bad_language' };
    if (!current || !suggestion) return { error: 'missing_fields' };
    if ([current, suggestion, notes].some((v) => tooLong(v, LIMITS.long)) || tooLong(page, 300)) {
      return { error: 'too_long' };
    }
    const safePage = /^https:\/\/[^\s]+$/.test(page) ? page : '';
    return {
      title: `[Translation] ${language}: ${titleSafe(current, 50)}`,
      labels: ['translation'],
      body: [
        '_Sent from the PokeNow site form (no GitHub account)._',
        '',
        `**Language:** \`${language}\``,
        `**Page:** ${safePage ? '`' + safePage.replace(/`/g, '') + '`' : '-'}`,
        '',
        '**Text on the site now**',
        fence(current),
        '**Better wording**',
        fence(suggestion),
        ...(notes ? ['**Notes**', fence(notes)] : []),
      ].join('\n'),
    };
  }

  if (input.type === 'hotspot') {
    const city = str(input.city);
    const spot = str(input.spot);
    const country = str(input.country).toUpperCase();
    const region = str(input.region);
    const coords = str(input.coords);
    const source = str(input.source);
    const note = str(input.note);
    if (!city || !spot || !coords || !source) return { error: 'missing_fields' };
    if ([city, spot, coords].some((v) => tooLong(v, LIMITS.short)) || [source, note].some((v) => tooLong(v, LIMITS.long))) {
      return { error: 'too_long' };
    }
    const m = coords.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
    const lat = m ? Number(m[1]) : NaN;
    const lng = m ? Number(m[2]) : NaN;
    if (!m || Math.abs(lat) > 90 || Math.abs(lng) > 180) return { error: 'bad_coords' };
    if (country && !/^[A-Z]{2}$/.test(country)) return { error: 'bad_country' };
    if (region && !REGIONS.includes(region)) return { error: 'bad_request' };
    return {
      title: `[Hotspot] ${titleSafe(city, 40)}, ${titleSafe(spot, 50)}`,
      labels: ['hotspot-suggestion'],
      body: [
        '_Sent from the PokeNow site form (no GitHub account)._',
        '',
        `**Coordinates:** \`${lat}, ${lng}\` · [OpenStreetMap](https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng})`,
        `**Country:** ${country ? '`' + country + '`' : '-'} · **Region:** ${region ? '`' + region + '`' : '-'}`,
        '',
        '**City**',
        fence(city),
        '**Spot**',
        fence(spot),
        '**Source for the coordinates**',
        fence(source),
        ...(note ? ['**Note**', fence(note)] : []),
        '',
        '_Maintainer: check the coordinates and source before adding it to `src/data/hotspots.ts`._',
      ].join('\n'),
    };
  }

  if (input.type === 'community') {
    const name = str(input.name);
    const platform = str(input.platform);
    const url = str(input.url);
    const hotspots = str(input.hotspots);
    const languages = str(input.languages);
    const description = str(input.description);
    if (!name || !platform || !url || !hotspots || !languages) return { error: 'missing_fields' };
    // Both rule checkboxes must be ticked ("on" from a form, or true).
    const ticked = (v) => v === true || v === 'on';
    if (!ticked(input.ruleNoCheat) || !ticked(input.ruleAdmin)) return { error: 'missing_fields' };
    if (!PLATFORMS.includes(platform)) return { error: 'bad_request' };
    if ([name, hotspots, languages].some((v) => tooLong(v, LIMITS.short)) || tooLong(url, 300) || tooLong(description, 300)) {
      return { error: 'too_long' };
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { error: 'bad_url' };
    }
    if (parsed.protocol !== 'https:' || /\s/.test(url)) return { error: 'bad_url' };
    // Headings match the GitHub issue form, so scripts/review-issue.mjs reads both the same way.
    return {
      title: `[Community] ${titleSafe(name, 60)}`,
      labels: ['community-listing'],
      body: [
        '_Sent from the PokeNow site form (no GitHub account)._',
        '',
        '### Community name',
        '',
        fence(name),
        '',
        '### Platform',
        '',
        platform,
        '',
        '### Public invite link',
        '',
        fence(url),
        '',
        '### Which PokeNow hotspot(s)?',
        '',
        fence(hotspots),
        '',
        '### Main language(s)',
        '',
        fence(languages),
        '',
        '### One-line description (optional)',
        '',
        description ? fence(description) : '_No response_',
        '',
        '### Community rules',
        '',
        '- [x] Our community does not allow spoofing, account trading, bots or cheat tools.',
        "- [x] I'm an admin of this community or have its admins' permission to list it.",
        '',
        '_Maintainer: open the link and check the community before adding it to `src/data/communities.ts`._',
      ].join('\n'),
    };
  }

  // A spot on the site is wrong: coordinates, access, opening hours or schedule.
  if (input.type === 'spot-error') {
    const spotId = str(input.spotId);
    const category = str(input.category);
    const details = str(input.details);
    const source = str(input.source);
    const page = str(input.page);
    if (!ALLOWED_SPOT_IDS.has(spotId)) return { error: 'unknown_spot' };
    if (!SPOT_ERROR_CATEGORIES.includes(category)) return { error: 'bad_category' };
    if (!details) return { error: 'missing_fields' };
    if (tooLong(details, 1000) || tooLong(source, 500) || tooLong(page, 300)) {
      return { error: 'too_long' };
    }
    const safePage = /^https:\/\/[^\s]+$/.test(page) ? page : '';
    return {
      title: `[Spot error] ${titleSafe(spotId, 50)}: ${SPOT_ERROR_LABELS[category]}`,
      labels: ['spot-error'],
      body: [
        '_Sent from the PokeNow site form (no GitHub account)._',
        '',
        `**Spot id:** \`${spotId}\``,
        `**Category:** \`${category}\``,
        `**Page:** ${safePage ? '`' + safePage.replace(/`/g, '') + '`' : '-'}`,
        '',
        '### What is wrong',
        '',
        fence(details),
        ...(source ? ['', '### Source', '', fence(source)] : []),
        '',
        '_Maintainer: open the spot page and check `src/data/hotspots.ts` (and the event feed) before changing the data._',
      ].join('\n'),
    };
  }

  return { error: 'bad_type' };
}

function cors(origin, env) {
  const allowed = str(env.ALLOWED_ORIGINS)
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return allowed.includes(origin)
    ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      }
    : null;
}

/** UTC day key, so a hash can't be used to follow one visitor across days. */
export function utcDay(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

/**
 * Privacy-preserving rate-limit id: SHA-256(salt | UTC date | IP), 24 hex chars.
 * Raw addresses never reach KV keys, memory maps or logs, and the daily salt
 * component keeps the value from being a stable long-term identifier.
 */
export async function hashIp(ip, salt, now = Date.now()) {
  if (!ip) return '';
  const mixed = `${salt || RATE_LIMIT_SALT_FALLBACK}|${utcDay(now)}|${ip}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(mixed));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 24);
}

function windowIndex(now) {
  return Math.floor(now / (TAG_RATE_WINDOW_SECONDS * 1000));
}

/**
 * Per-(hashed IP, spot, tag) 15-minute cooldown plus a cross-spot burst cap.
 * Returns 'ok' | 'cooldown' | 'rate_limited'.
 */
async function recordTagVote(env, ipHash, spotId, tag, now = Date.now()) {
  if (!ipHash) return 'ok';
  const cooldownKey = `vote:${ipHash}:${spotId}:${tag}`;
  const burstKey = `burst:${ipHash}:${windowIndex(now)}`;

  if (env?.SPOT_TAGS) {
    const [cooldown, burst] = await Promise.all([env.SPOT_TAGS.get(cooldownKey), env.SPOT_TAGS.get(burstKey)]);
    if (cooldown) return 'cooldown';
    const used = Number(burst || 0);
    if (Number.isFinite(used) && used >= TAG_BURST_LIMIT) return 'rate_limited';
    await Promise.all([
      env.SPOT_TAGS.put(cooldownKey, '1', { expirationTtl: TAG_VOTE_COOLDOWN_SECONDS }),
      env.SPOT_TAGS.put(burstKey, String(used + 1), { expirationTtl: TAG_RATE_WINDOW_SECONDS }),
    ]);
    return 'ok';
  }

  const cooldownUntil = memVotes.get(cooldownKey);
  if (cooldownUntil && cooldownUntil > now) return 'cooldown';
  const used = memBurst.get(burstKey) ?? 0;
  if (used >= TAG_BURST_LIMIT) return 'rate_limited';
  memVotes.set(cooldownKey, now + TAG_VOTE_COOLDOWN_SECONDS * 1000);
  memBurst.set(burstKey, used + 1);
  pruneMemory(now);
  return 'ok';
}

/** Keeps the in-memory fallback (tests, local `wrangler dev` without KV) bounded. */
function pruneMemory(now) {
  if (memVotes.size > 5000) {
    for (const [key, until] of memVotes) if (until <= now) memVotes.delete(key);
  }
  if (memBurst.size > 5000) {
    const current = windowIndex(now);
    for (const key of memBurst.keys()) if (!key.endsWith(`:${current}`)) memBurst.delete(key);
  }
}

function pruneExpiredTags(rawTags, now = Date.now()) {
  const cutoff = now - TAG_TTL_SECONDS * 1000;
  const out = {};
  for (const [spotId, entry] of Object.entries(rawTags || {})) {
    if (!entry || typeof entry !== 'object') continue;
    const next = {};
    for (const key of VALID_TAGS) {
      const item = entry[key];
      if (item && typeof item.count === 'number' && item.count > 0 && typeof item.updatedAt === 'number' && item.updatedAt > cutoff) {
        next[key] = { count: item.count, updatedAt: item.updatedAt };
      }
    }
    if (Object.keys(next).length > 0) out[spotId] = next;
  }
  return out;
}

async function readAllTags(env, now = Date.now()) {
  if (env?.SPOT_TAGS) {
    const stored = await env.SPOT_TAGS.get(TAGS_INDEX_KEY, 'json').catch(() => null);
    return pruneExpiredTags(stored || {}, now);
  }
  const obj = {};
  for (const [k, v] of memTags.entries()) obj[k] = v;
  return pruneExpiredTags(obj, now);
}

async function writeAllTags(env, tags) {
  if (env?.SPOT_TAGS) {
    await env.SPOT_TAGS.put(TAGS_INDEX_KEY, JSON.stringify(tags), { expirationTtl: TAG_TTL_SECONDS });
    return;
  }
  memTags.clear();
  for (const [k, v] of Object.entries(tags)) memTags.set(k, v);
}

/** Reads a JSON body, refusing anything over `maxBytes` (header or actual size). */
async function readJsonBody(request, maxBytes) {
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(declared) && declared > maxBytes) return { error: 'too_long' };
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > maxBytes) return { error: 'too_long' };
  try {
    return { value: JSON.parse(raw) };
  } catch {
    return { error: 'bad_request' };
  }
}

const json = (status, data, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });

async function verifyTurnstile(token, ip, secret) {
  if (!secret) {
    console.error('TURNSTILE_SECRET is not set (Worker → Settings → Variables and Secrets, type Secret)');
    return false;
  }
  if (!token) {
    console.warn('turnstile token missing');
    return false;
  }
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const data = await r.json().catch(() => ({}));
  if (data.success !== true) console.warn('turnstile rejected', JSON.stringify(data['error-codes'] ?? r.status));
  return data.success === true;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = cors(origin, env);
    try {
      return await handle(request, env, origin, headers);
    } catch (err) {
      // Keep CORS headers on failures too, or the browser only sees a "network error".
      console.error('report failed', err instanceof Error ? err.stack || err.message : String(err));
      return json(500, { error: 'server' }, headers ?? {});
    }
  },
};

async function handle(request, env, origin, headers) {
  const url = new URL(request.url);
  if (url.pathname === '/tags') {
    if (!headers) {
      console.warn('origin not allowed', origin || '(none)');
      return json(403, { error: 'origin' });
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method === 'GET') {
      const tags = await readAllTags(env);
      return json(
        200,
        { tags, ttlSeconds: TAG_TTL_SECONDS, minSampleSize: MIN_TAG_SAMPLE_SIZE },
        { ...headers, 'Cache-Control': 'public, max-age=15' },
      );
    }
    if (request.method === 'POST') {
      const body = await readJsonBody(request, TAGS_MAX_BODY_BYTES);
      if (body.error === 'too_long') return json(413, { error: 'too_long' }, headers);
      if (body.error) return json(400, { error: body.error }, headers);

      const spotId = str(body.value?.spotId);
      const tag = str(body.value?.tag);
      if (!ALLOWED_SPOT_IDS.has(spotId)) return json(400, { error: 'unknown_spot' }, headers);
      if (!VALID_TAGS.has(tag)) return json(400, { error: 'bad_request' }, headers);

      // Only a salted daily hash is ever kept; the raw address stays in this scope.
      const ipHash = await hashIp(request.headers.get('CF-Connecting-IP'), env.RATE_LIMIT_SALT);
      const verdict = await recordTagVote(env, ipHash, spotId, tag);
      if (verdict === 'cooldown') return json(429, { error: 'cooldown' }, headers);
      if (verdict === 'rate_limited') return json(429, { error: 'rate_limited' }, headers);

      const now = Date.now();
      const all = await readAllTags(env, now);
      const current = all[spotId] || {};
      const prevCount = current[tag]?.count ?? 0;
      const entry = { count: prevCount + 1, updatedAt: now };
      all[spotId] = { ...current, [tag]: entry };
      await writeAllTags(env, all);
      return json(200, { ok: true, spotId, tag, entry }, headers);
    }
    return json(405, { error: 'method' }, headers);
  }

  if (url.pathname !== '/report') return json(404, { error: 'not_found' });
  if (!headers) {
    console.warn('origin not allowed', origin || '(none)');
    return json(403, { error: 'origin' });
  }
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return json(405, { error: 'method' }, headers);
  if (Number(request.headers.get('Content-Length') || 0) > 16_000) return json(413, { error: 'too_long' }, headers);

  let input;
  try {
    input = await request.json();
  } catch {
    return json(400, { error: 'bad_request' }, headers);
  }

  const ok = await verifyTurnstile(str(input?.turnstileToken), request.headers.get('CF-Connecting-IP'), env.TURNSTILE_SECRET);
  if (!ok) return json(403, { error: 'captcha' }, headers);

  const issue = buildIssue(input);
  if (issue.error) return json(400, { error: issue.error }, headers);

  const gh = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.ISSUE_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'pokenow-report-worker',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ title: issue.title, body: issue.body, labels: issue.labels }),
  });
  if (!env.ISSUE_TOKEN) console.error('ISSUE_TOKEN is not set (Worker → Settings → Variables and Secrets, type Secret)');
  if (!gh.ok) {
    console.error('github issue failed', gh.status, (await gh.text().catch(() => '')).slice(0, 300));
    return json(502, { error: 'github' }, headers);
  }
  return json(201, { ok: true }, headers);
}
