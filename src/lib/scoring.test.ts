import { beforeAll, describe, expect, it } from 'vitest';
import { HOTSPOTS } from '../data/hotspots';
import { suggestedCooldownMinutes } from '../data/cooldowns';
import type { EventCalendar, Hotspot, ScoredHotspot } from '../types';
import { classify, compareScored, rankHotspots, scoreHotspot, secondsUntil } from './scoring';
import { formatClockShort, getLocalClock, isValidTimeZone, nextWallClockInstant } from './time';
import { distanceKm, formatCoords } from './geo';
import { communityReportsTransparency, cooldownTransparency, eventsTransparency, rankingTransparency } from './transparency';

const spot = (over: Partial<Hotspot>): Hotspot => ({
  id: 'x',
  city: 'X',
  spot: 'X',
  countryCode: 'JP',
  region: 'Asia-Pacific',
  lat: 0,
  lng: 0,
  timeZone: 'UTC',
  ...over,
});

describe('dataset (hotspots.ts)', () => {
  it('has at least 15 spots with unique ids', () => {
    expect(HOTSPOTS.length).toBeGreaterThanOrEqual(15);
    expect(new Set(HOTSPOTS.map((h) => h.id)).size).toBe(HOTSPOTS.length);
  });

  it.each(HOTSPOTS.map((h) => [h.id, h] as const))('%s is valid', (_id, h) => {
    expect(isValidTimeZone(h.timeZone)).toBe(true);
    expect(h.lat).toBeGreaterThanOrEqual(-90);
    expect(h.lat).toBeLessThanOrEqual(90);
    expect(h.lng).toBeGreaterThanOrEqual(-180);
    expect(h.lng).toBeLessThanOrEqual(180);
    expect(h.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(h.countryCode).toMatch(/^[A-Z]{2}$/);
  });
});

describe('time utils', () => {
  it('handles DST automatically (London: GMT in Jan, BST in Jul)', () => {
    expect(getLocalClock(new Date('2026-01-15T18:30:00Z'), 'Europe/London').hour).toBe(18);
    expect(getLocalClock(new Date('2026-07-15T18:30:00Z'), 'Europe/London').hour).toBe(19);
  });

  it('handles southern-hemisphere DST (Sydney: AEDT in Jan = UTC+11)', () => {
    expect(getLocalClock(new Date('2026-01-15T07:00:00Z'), 'Australia/Sydney').hour).toBe(18);
    expect(getLocalClock(new Date('2026-07-15T07:00:00Z'), 'Australia/Sydney').hour).toBe(17);
  });

  it('returns 0 (not 24) at local midnight', () => {
    expect(getLocalClock(new Date('2026-03-01T15:00:00Z'), 'Asia/Tokyo').hour).toBe(0);
  });

  it('reports the local weekday', () => {
    // 2026-11-18 is a Wednesday. 09:00Z = 18:00 in Tokyo (UTC+9).
    const c = getLocalClock(new Date('2026-11-18T09:00:00Z'), 'Asia/Tokyo');
    expect(c.weekday).toBe(3);
    expect(c.hour).toBe(18);
  });

  it('formats scheduled clock times without seconds', () => {
    const clock = { hour: 9, minute: 5, second: 42, weekday: 1, secondsOfDay: 9 * 3600 + 5 * 60 + 42, ymd: '2026-11-16' };
    expect(formatClockShort(clock)).toBe('09:05');
  });
});

describe('DST-exact countdowns', () => {
  it('keeps spring-forward countdowns exact (America/New_York, 2026-03-08)', () => {
    // 2026-03-07 23:30 EST; clocks jump 02:00 → 03:00 the next morning.
    const before = new Date('2026-03-08T04:30:00Z');
    expect(getLocalClock(before, 'America/New_York').secondsOfDay).toBe(23 * 3600 + 30 * 60);
    // 11:00 EDT is 15:00Z: 10.5 h away, not the naive 11.5 h.
    expect(nextWallClockInstant(before, 'America/New_York', 11)).toBe(Date.parse('2026-03-08T15:00:00Z'));
    const s = scoreHotspot(spot({ timeZone: 'America/New_York' }), before);
    expect(s.tier).toBe('upcoming');
    expect(s.secondsUntilNextWindow).toBe(10.5 * 3600);
    expect(s.nextWindow).toBe('peak');
    // 18:00 EDT is 22:00Z: 17.5 h away.
    expect(nextWallClockInstant(before, 'America/New_York', 18)).toBe(Date.parse('2026-03-08T22:00:00Z'));
    expect(nextGoldenWindowAt(before, 'America/New_York', null)).toEqual({ live: false, secondsUntil: 17.5 * 3600 });
  });

  it('keeps fall-back countdowns exact (America/New_York, 2026-11-01)', () => {
    // 2026-10-31 23:30 EDT; clocks fall back 02:00 → 01:00, so the day lasts 25 h.
    const before = new Date('2026-11-01T03:30:00Z');
    // 11:00 EST is 16:00Z: 12.5 h away, not the naive 11.5 h.
    expect(nextWallClockInstant(before, 'America/New_York', 11)).toBe(Date.parse('2026-11-01T16:00:00Z'));
    const s = scoreHotspot(spot({ timeZone: 'America/New_York' }), before);
    expect(s.secondsUntilNextWindow).toBe(12.5 * 3600);
    // 18:00 EST is 23:00Z: 19.5 h away.
    expect(nextWallClockInstant(before, 'America/New_York', 18)).toBe(Date.parse('2026-11-01T23:00:00Z'));
    expect(nextGoldenWindowAt(before, 'America/New_York', null)).toEqual({ live: false, secondsUntil: 19.5 * 3600 });
  });

  it('rolls over the local date at 23:30', () => {
    const late = new Date('2026-11-18T14:30:00Z'); // 23:30 in Tokyo
    expect(nextWallClockInstant(late, 'Asia/Tokyo', 11)).toBe(Date.parse('2026-11-19T02:00:00Z'));
    expect(nextWallClockInstant(late, 'Asia/Tokyo', 18)).toBe(Date.parse('2026-11-19T09:00:00Z'));
    const s = scoreHotspot(spot({ timeZone: 'Asia/Tokyo' }), late);
    expect(s.tier).toBe('upcoming');
    expect(s.nextWindow).toBe('peak');
    expect(s.secondsUntilNextWindow).toBe(11.5 * 3600);
    // The next Wednesday Raid Hour is a full local week away.
    expect(nextGoldenWindowAt(late, 'Asia/Tokyo', 3)).toEqual({
      live: false,
      secondsUntil: 6 * 86400 + 18.5 * 3600,
    });
  });

  it('reports a live golden window with DST-exact time left', () => {
    const during = new Date('2026-11-01T23:30:00Z'); // 18:30 EST
    expect(nextGoldenWindowAt(during, 'America/New_York', null)).toEqual({ live: true, secondsLeft: 30 * 60 });
  });
});

describe('classification', () => {
  const at = (h: number, m = 0) => ({ hour: h, minute: m, second: 0, weekday: 1, secondsOfDay: h * 3600 + m * 60, ymd: '2026-11-16' });
  it('uses half-open windows', () => {
    expect(classify(at(10, 59))).toBe('upcoming');
    expect(classify(at(11))).toBe('peak');
    expect(classify(at(17, 59))).toBe('peak');
    expect(classify(at(18))).toBe('golden');
    expect(classify(at(18, 59))).toBe('golden');
    expect(classify(at(19))).toBe('peak');
    expect(classify(at(19, 59))).toBe('peak');
    expect(classify(at(20))).toBe('upcoming');
    expect(classify(at(0))).toBe('upcoming');
  });

  it('secondsUntil wraps around midnight', () => {
    expect(secondsUntil(11 * 3600, 23 * 3600)).toBe(12 * 3600);
    expect(secondsUntil(11 * 3600, 11 * 3600)).toBe(0);
  });
});

describe('ranking', () => {
  // Wednesday 2026-11-18 09:00Z → Tokyo 18:00 (golden, Raid Hour), Seoul 18:00 (golden).
  const wed = new Date('2026-11-18T09:00:00Z');

  it('labels Wednesday golden time as Raid Hour and Thursday as Spotlight Hour', () => {
    expect(scoreHotspot(spot({ timeZone: 'Asia/Tokyo' }), wed).eventLabel).toBe('Raid Hour');
    const thu = new Date('2026-11-19T09:00:00Z');
    expect(scoreHotspot(spot({ timeZone: 'Asia/Tokyo' }), thu).eventLabel).toBe('Spotlight Hour');
    const tue = new Date('2026-11-17T09:00:00Z');
    expect(scoreHotspot(spot({ timeZone: 'Asia/Tokyo' }), tue).eventLabel).toBe('Golden Time');
  });

  it('golden beats peak', () => {
    const golden = scoreHotspot(spot({ id: 'g', timeZone: 'Asia/Tokyo' }), wed); // 18:00
    const peak = scoreHotspot(spot({ id: 'p', timeZone: 'Asia/Shanghai' }), wed); // 17:00
    expect([peak, golden].sort(compareScored)[0].hotspot.id).toBe('g');
  });

  it('breaks ties between spots on the same clock by distance from the last action', () => {
    const near = spot({ id: 'z-near', timeZone: 'Asia/Tokyo', lat: 35.0, lng: 135.0 });
    const far = spot({ id: 'a-far', timeZone: 'Asia/Seoul', lat: 37.5, lng: 127.0 });
    // Last action 3 hours ago: no cooldown left anywhere, but the distance is known.
    const travel = {
      mode: 'cooldown',
      origin: { lat: 35.0, lng: 135.1, label: 'here' },
      lastActionAt: wed.getTime() - 3 * 3600 * 1000,
    } as const;
    const ranked = rankHotspots([far, near], wed, travel);
    expect(ranked[0].hotspot.id).toBe('z-near');
    // Without a location the order falls back to the id.
    expect(rankHotspots([far, near], wed)[0].hotspot.id).toBe('a-far');
  });

  it('when everything is quiet, recommends the spot that opens soonest', () => {
    const t = new Date('2026-11-18T13:30:00Z');
    // Honolulu 03:30 (opens in 7h30), Los Angeles 05:30 (opens in 5h30), Tokyo 22:30 (opens in 12h30)
    const ranked = rankHotspots(
      [
        spot({ id: 'hnl', timeZone: 'Pacific/Honolulu' }),
        spot({ id: 'lax', timeZone: 'America/Los_Angeles' }),
        spot({ id: 'tyo', timeZone: 'Asia/Tokyo' }),
      ],
      t,
    );
    expect(ranked.every((s) => s.tier === 'upcoming')).toBe(true);
    expect(ranked[0].hotspot.id).toBe('lax');
    expect(ranked[0].secondsUntilNextWindow).toBe(5.5 * 3600);
    expect(ranked[0].nextWindow).toBe('peak');
  });

  it('always returns a recommendation for the real dataset at any hour', () => {
    for (let h = 0; h < 24 * 7; h++) {
      const ranked = rankHotspots(HOTSPOTS, new Date(Date.UTC(2026, 10, 16, h)));
      expect(ranked).toHaveLength(HOTSPOTS.length);
      expect(ranked[0]).toBeDefined();
    }
  });
});

describe('scheduled events vs local-time estimates', () => {
  const seoul = spot({ id: 'sel', timeZone: 'Asia/Seoul' });
  const wed = new Date('2026-11-18T09:00:00Z');
  const calendar: EventCalendar = {
    raidHour: new Set(['2026-11-18']),
    spotlight: new Set(['2026-11-19']),
    source: 'feed',
  };

  it('separates a feed Raid Hour, Spotlight Hour and plain Golden Time', () => {
    const rh = scoreHotspot(seoul, new Date('2026-11-18T09:30:00Z'), undefined, calendar);
    expect(rh.tier).toBe('golden');
    expect(rh.status).toBe('raid-hour');
    expect(rh.eventLabel).toBe('Raid Hour');
    expect(rh.eventKind).toBe('raid-hour');
    expect(rh.isScheduledEvent).toBe(true);
    expect(rh.scheduleStatus).toBe('feed');
    expect(rh.reason).toMatchObject({ kind: 'raid-hour', dataBasis: 'event-schedule', liveActivityAvailable: false });
    expect(rh.reason?.endsInSeconds).toBe(30 * 60);

    const sh = scoreHotspot(seoul, new Date('2026-11-19T09:30:00Z'), undefined, calendar);
    expect(sh.eventLabel).toBe('Spotlight Hour');
    expect(sh.eventKind).toBe('spotlight');
    expect(sh.isScheduledEvent).toBe(true);
    expect(sh.reason).toMatchObject({ kind: 'spotlight-hour', dataBasis: 'event-schedule' });

    // Monday 18:30 with a loaded feed is an estimate, not a scheduled event.
    const mon = scoreHotspot(seoul, new Date('2026-11-16T09:30:00Z'), undefined, calendar);
    expect(mon.tier).toBe('golden');
    expect(mon.status).toBe('raid-hour'); // the badge stays gold for the golden tier
    expect(mon.eventLabel).toBe('Golden Time');
    expect(mon.eventKind).toBeNull();
    expect(mon.isScheduledEvent).toBe(false);
    expect(mon.reason).toMatchObject({
      kind: 'golden-estimate',
      dataBasis: 'local-time-estimate',
      liveActivityAvailable: false,
    });
  });

  it('labels the weekly fallback as a schedule estimate, not a feed fact', () => {
    const fallback = scoreHotspot(seoul, new Date('2026-11-11T09:30:00Z'));
    expect(fallback.eventKind).toBe('raid-hour');
    expect(fallback.isScheduledEvent).toBe(true);
    expect(fallback.scheduleStatus).toBe('fallback-weekly');
    expect(fallback.reason).toMatchObject({ kind: 'raid-hour', dataBasis: 'schedule-plus-estimate' });
  });

  it('prioritises scheduled Raid Hour > Spotlight Hour > Golden Time inside golden', () => {
    const goldenScored = (id: string, over: Partial<ScoredHotspot> = {}): ScoredHotspot => {
      const base = scoreHotspot(spot({ id, timeZone: 'UTC' }), new Date('2026-11-16T18:30:00Z'));
      return { ...base, plan: { ...base.plan, arrivalTier: 'golden' }, ...over };
    };
    const raid = goldenScored('z-raid', { eventKind: 'raid-hour', isScheduledEvent: true, eventLabel: 'Raid Hour' });
    const spotlight = goldenScored('a-spot', {
      eventKind: 'spotlight',
      isScheduledEvent: true,
      eventLabel: 'Spotlight Hour',
    });
    const estimate = goldenScored('b-est');
    expect([estimate, spotlight, raid].sort(compareScored).map((s) => s.hotspot.id)).toEqual([
      'z-raid',
      'a-spot',
      'b-est',
    ]);
  });

  it('lets a real 14:00 Raid Day outrank an 18:30 Golden Time estimate', () => {
    const raidDay: EventCalendar = {
      raidHour: new Set(),
      spotlight: new Set(),
      source: 'feed',
      windows: [
        {
          id: 'rd',
          kind: 'raid-day',
          name: 'Mega Mewtwo Raid Day',
          start: '2026-11-21T14:00:00.000',
          end: '2026-11-21T17:00:00.000',
          link: 'https://leekduck.com/events/rd/',
        },
      ],
    };
    const t = new Date('2026-11-21T06:30:00Z'); // 15:30 Seoul, 18:30 Kamchatka
    const seoulSpot = spot({ id: 'rd-seoul', timeZone: 'Asia/Seoul' });
    const kamchatka = spot({ id: 'kam', timeZone: 'Asia/Kamchatka', lat: 53.0, lng: 158.6 });

    const rd = scoreHotspot(seoulSpot, t, undefined, raidDay);
    expect(rd.eventKind).toBe('raid-day');
    expect(rd.secondsLeftInWindow).toBe(1.5 * 3600);

    const estimate = scoreHotspot(kamchatka, t, undefined, raidDay);
    expect(estimate.tier).toBe('golden');
    expect(estimate.isScheduledEvent).toBe(false);

    const ranked = rankHotspots([kamchatka, seoulSpot], t, undefined, raidDay);
    expect(ranked[0].hotspot.id).toBe('rd-seoul');
    expect(ranked[0].reason?.tieBreaker).toBe('scheduled-event');
  });

  it('explains ties for equal clocks with and without a travel origin', () => {
    const a = spot({ id: 'a', city: 'Tokyo', timeZone: 'Asia/Tokyo', lat: 35.6896, lng: 139.7006 });
    const z = spot({ id: 'z', city: 'Seoul', timeZone: 'Asia/Seoul', lat: 37.5665, lng: 126.978 });

    const ranked = rankHotspots([z, a], wed);
    expect(ranked[0].hotspot.id).toBe('a');
    expect(ranked[0].reason?.tieBreaker).toBe('alphabetical-id');

    const travel = {
      mode: 'cooldown' as const,
      origin: { lat: z.lat, lng: z.lng, label: 'Seoul' },
      lastActionAt: wed.getTime() - 3 * 3600 * 1000,
    };
    const nearer = rankHotspots([a, z], wed, travel);
    expect(nearer[0].hotspot.id).toBe('z');
    expect(nearer[0].reason?.tieBreaker).toBe('closer-distance');
    expect(nearer[0].reason?.liveActivityAvailable).toBe(false);
  });
});

describe('geo & cooldown', () => {
  it('formats coordinates with 4 decimals', () => {
    expect(formatCoords({ lat: 40.7536, lng: -73.9832 })).toBe('40.7536, -73.9832');
  });

  it('computes a plausible NYC → London distance (~5,570 km)', () => {
    const km = distanceKm({ lat: 40.7536, lng: -73.9832 }, { lat: 51.5073, lng: -0.1657 });
    expect(km).toBeGreaterThan(5500);
    expect(km).toBeLessThan(5650);
  });

  it('caps cooldown at 120 minutes', () => {
    expect(suggestedCooldownMinutes(0.5)).toBe(1);
    expect(suggestedCooldownMinutes(20000)).toBe(120);
  });
});

describe('cooldown / soft-ban aware planning', () => {
  // Wed 2026-11-18 09:00Z → Tokyo & Seoul 18:00 (golden). Taipei 17:00 (peak).
  const wed = new Date('2026-11-18T09:00:00Z');
  const tokyo = spot({ id: 'tyo', timeZone: 'Asia/Tokyo', lat: 35.6896, lng: 139.7006 });
  const busan = spot({ id: 'pus', timeZone: 'Asia/Seoul', lat: 35.1578, lng: 129.0592 });

  it('free mode keeps the original ranking (waits are all 0)', () => {
    const r = rankHotspots([busan, tokyo], wed);
    // Same clock, no location: the stable id order decides.
    expect(r.map((s) => s.hotspot.id)).toEqual(['pus', 'tyo']);
    expect(r.every((s) => s.plan.waitSeconds === 0 && s.plan.distanceKm === null)).toBe(true);
  });

  it('prefers the reachable golden spot when another needs a long wait', () => {
    // Last action in Busan just now: Busan is 0 km away, Tokyo ~970 km (≈100 min wait).
    const travel = {
      mode: 'cooldown' as const,
      origin: { lat: busan.lat, lng: busan.lng, label: 'Busan' },
      lastActionAt: wed.getTime(),
    };
    const r = rankHotspots([tokyo, busan], wed, travel);
    expect(r[0].hotspot.id).toBe('pus');
    expect(r[0].plan.waitSeconds).toBe(0);
    const t = r.find((s) => s.hotspot.id === 'tyo')!;
    expect(t.plan.distanceKm).toBeGreaterThan(900);
    expect(t.plan.waitSeconds).toBe(100 * 60);
    // Arriving in Tokyo at 19:40 → golden is over, peak has 20 min left → still peak.
    expect(t.plan.arrivalTier).toBe('peak');
  });

  it('subtracts time already elapsed since the last action', () => {
    const travel = {
      mode: 'softban' as const,
      origin: { lat: busan.lat, lng: busan.lng, label: 'Busan' },
      lastActionAt: wed.getTime() - 95 * 60 * 1000,
    };
    const t = scoreHotspot(tokyo, wed, travel);
    expect(t.plan.waitSeconds).toBe(5 * 60);
  });

  it('treats everything as free after 2 hours without actions', () => {
    const travel = {
      mode: 'cooldown' as const,
      origin: { lat: 0, lng: 0, label: 'Null Island' },
      lastActionAt: wed.getTime() - 121 * 60 * 1000,
    };
    expect(rankHotspots(HOTSPOTS, wed, travel).every((s) => s.plan.waitSeconds === 0)).toBe(true);
  });

  it('does not count a window that closes within 15 minutes of arrival', () => {
    // Taipei 19:50 on arrival (peak ends 20:00) → upcoming.
    const taipei = spot({ id: 'tpe', timeZone: 'Asia/Taipei', lat: 25.0478, lng: 121.517 });
    const start = new Date('2026-11-18T11:28:00Z'); // Taipei 19:28, arrival 19:50
    const s = scoreHotspot(taipei, start, {
      mode: 'cooldown',
      origin: { lat: 25.0478, lng: 122.0, label: 'nearby' }, // ~48 km → 22 min
      lastActionAt: start.getTime(),
    });
    expect(s.plan.waitSeconds).toBe(22 * 60);
    expect(s.plan.arrivalTier).toBe('upcoming');
  });
});

import { nextGoldenWindow, nextGoldenWindowAt } from './events';
import { matchLocale, formatDurationWith, loadMessages, LOCALE_CODES, LANGUAGE_NAMES, type Locale } from '../i18n';
import type { Messages } from '../i18n/types';
import { currentSpot } from './routes';

describe('event countdowns', () => {
  const clock = (weekday: number, h: number, m = 0) => ({ hour: h, minute: m, second: 0, weekday, secondsOfDay: h * 3600 + m * 60, ymd: '2026-11-16' });

  it('golden hour: later today, tomorrow, or live', () => {
    expect(nextGoldenWindow(clock(1, 17), null)).toEqual({ live: false, secondsUntil: 3600 });
    expect(nextGoldenWindow(clock(1, 18, 30), null)).toEqual({ live: true, secondsLeft: 1800 });
    expect(nextGoldenWindow(clock(1, 19), null)).toEqual({ live: false, secondsUntil: 23 * 3600 });
  });

  it('Raid Hour (Wednesday): this week, next week, or live', () => {
    expect(nextGoldenWindow(clock(1, 18), 3)).toEqual({ live: false, secondsUntil: 2 * 86400 });
    expect(nextGoldenWindow(clock(3, 18, 15), 3)).toEqual({ live: true, secondsLeft: 45 * 60 });
    expect(nextGoldenWindow(clock(3, 20), 3)).toEqual({ live: false, secondsUntil: 7 * 86400 - 2 * 3600 });
  });
});

describe('i18n', () => {
  it('matches browser languages to supported locales', () => {
    expect(matchLocale('ko-KR')).toBe('ko');
    expect(matchLocale('pt-PT')).toBe('pt-BR');
    expect(matchLocale('zh-HK')).toBe('zh-TW');
    expect(matchLocale('zh-CN')).toBeNull();
    expect(matchLocale('es-419')).toBe('es-419');
    expect(matchLocale('es-MX')).toBe('es-419');
    expect(matchLocale('es-ES')).toBe('es');
    expect(matchLocale('ru')).toBeNull();
  });

  const all = {} as Record<Locale, Messages>;
  beforeAll(async () => {
    for (const c of LOCALE_CODES) all[c] = await loadMessages(c);
  });
  const LOCALES = all;

  it('formats durations per locale', () => {
    expect(formatDurationWith(LOCALES.en, 3 * 3600 + 7 * 60)).toBe('3h 07m');
    expect(formatDurationWith(LOCALES.ko, 3 * 3600 + 7 * 60)).toBe('3시간 07분');
    expect(formatDurationWith(LOCALES.ja, 3 * 3600 + 7 * 60)).toBe('3時間07分');
    expect(formatDurationWith(LOCALES.de, 125)).toBe('2 Min. 05 Sek.');
    expect(formatDurationWith(LOCALES.en, 103 * 3600 + 22 * 60)).toBe('4d 07h');
    expect(formatDurationWith(LOCALES.ko, 30 * 3600)).toBe('1일 06시간');
  });

  it('every locale has the same keys as English', () => {
    const keys = (o: object, p = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`],
      );
    const en = keys(LOCALES.en).sort();
    for (const [code, msgs] of Object.entries(LOCALES)) expect(keys(msgs).sort(), code).toEqual(en);
  });

  it('every locale loads its own file, and the picker names match', () => {
    for (const c of LOCALE_CODES) {
      if (c !== 'en') expect(all[c], c).not.toBe(all.en);
      expect(all[c].languageName, c).toBe(LANGUAGE_NAMES[c]);
    }
  });
});

describe('routes', () => {
  it('finds the spot from the path, with or without .html', () => {
    expect(currentSpot('/pokenow/tokyo-harajuku')?.city).toBe('Tokyo');
    expect(currentSpot('/tokyo-harajuku.html')?.city).toBe('Tokyo');
    expect(currentSpot('/pokenow/')).toBeNull();
    expect(currentSpot('/pokenow/privacy.html')).toBeNull();
  });
});

import { detectPlatform, campfireHref } from './platform';

describe('platform detection for store links', () => {
  const ua = {
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    ipadOS: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36',
    linux: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
    windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
  };
  it('sends each platform to the right place', () => {
    expect(detectPlatform(ua.iphone, 5)).toBe('ios');
    expect(detectPlatform(ua.ipadOS, 5)).toBe('ios');
    expect(detectPlatform(ua.ipadOS, 0)).toBe('other'); // a real Mac
    expect(detectPlatform(ua.android, 5)).toBe('android');
    expect(detectPlatform(ua.linux, 0)).toBe('other');
    expect(detectPlatform(ua.windows, 0)).toBe('other');
    expect(campfireHref('ios')).toContain('apps.apple.com');
    expect(campfireHref('android')).toContain('play.google.com');
    expect(campfireHref('other')).toBe('https://campfire.scopely.com/en/');
  });
});

import { allCommunities, communitiesFor, type Community } from '../data/communities';

describe('community directory', () => {
  const base = { platform: 'discord' as const, url: 'https://example.com', languages: ['en'], checkedAt: '2026-11-15' };
  const list: Community[] = [
    { ...base, id: 'global', name: 'Global', hotspots: ['*'] },
    { ...base, id: 'busan', name: 'Busan', hotspots: ['busan-seomyeon'] },
  ];
  it('shows local communities first, then global ones', () => {
    expect(communitiesFor('busan-seomyeon', list).map((c) => c.id)).toEqual(['busan', 'global']);
    expect(communitiesFor('tokyo-shinjuku', list).map((c) => c.id)).toEqual(['global']);
    expect(communitiesFor(null, list).map((c) => c.id)).toEqual(['global']);
  });
  it('lists global communities first, then local ones for the full directory', () => {
    expect(allCommunities([list[1], list[0]]).map((c) => c.id)).toEqual(['global', 'busan']);
  });
});

describe('data transparency', () => {
  const fetchedAt = 1_700_000_000_000;
  const records = [
    rankingTransparency('feed'),
    rankingTransparency('feed-empty'),
    rankingTransparency('fallback-weekly'),
    eventsTransparency({ status: 'loading' }),
    eventsTransparency({ status: 'ready', events: [], fetchedAt, stale: false }),
    eventsTransparency({ status: 'ready', events: [], fetchedAt, stale: true, refreshFailed: true }),
    eventsTransparency({ status: 'error', errorMessage: 'HTTP 503' }),
    cooldownTransparency(),
    communityReportsTransparency(true),
    communityReportsTransparency(false),
  ];

  it('returns complete records with verifiable sources', () => {
    for (const r of records) {
      expect(r.source.length).toBeGreaterThan(0);
      expect(r.methodology.length).toBeGreaterThan(0);
      expect(r.limitations.length).toBeGreaterThan(0);
      expect(r.sourceUrl.startsWith('https://')).toBe(true);
      expect(['live', 'cached', 'stale', 'fallback', 'unavailable']).toContain(r.status);
    }
    expect(new Set(records.map((r) => r.id))).toEqual(new Set(['ranking', 'events', 'cooldown', 'community-reports']));
  });

  it('separates a failed refresh, an empty feed and no feed at all', () => {
    expect(eventsTransparency({ status: 'ready', events: [], fetchedAt, stale: false }).status).toBe('live');
    const stale = eventsTransparency({ status: 'ready', events: [], fetchedAt, stale: true, refreshFailed: true });
    expect(stale.status).toBe('stale');
    expect(stale.lastFetchedAt).toBe(fetchedAt);
    expect(eventsTransparency({ status: 'error', errorMessage: 'HTTP 503' }).status).toBe('unavailable');
    expect(rankingTransparency('feed').status).toBe('live');
    expect(rankingTransparency('feed-empty').status).toBe('fallback');
    expect(rankingTransparency('fallback-weekly').status).toBe('fallback');
  });

  it('never claims live player activity or operator approval', () => {
    expect(rankingTransparency('feed').limitations).toMatch(/does not measure live player/i);
    expect(cooldownTransparency().limitations).toMatch(/never published a cooldown table/i);
    expect(communityReportsTransparency(true).limitations).toMatch(/not automatically verified/i);
  });
});
