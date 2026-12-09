import { describe, expect, it } from 'vitest';
import { HOTSPOTS } from '../data/hotspots';
import type { Hotspot } from '../types';
import { instantIn, type GoEvent } from './schedule';
import {
  ESTIMATED_EVENING,
  ESTIMATED_PEAK,
  buildDayWindows,
  buildTimelineEntries,
  groupHotspotsByOffset,
  type TimeZoneWave,
} from './timeline';

const spot = (id: string): Hotspot => {
  const found = HOTSPOTS.find((h) => h.id === id);
  if (!found) throw new Error(`missing fixture hotspot ${id}`);
  return found;
};

const waveWith = (waves: readonly TimeZoneWave[], city: string): TimeZoneWave => {
  const found = waves.find((w) => w.hotspots.some((h) => h.city === city));
  if (!found) throw new Error(`no wave contains ${city}`);
  return found;
};

const ev = (over: Partial<GoEvent> = {}): GoEvent => ({
  id: 'e',
  kind: 'raid-hour',
  name: 'Test Event',
  start: '2026-11-18T18:00:00.000',
  end: '2026-11-18T19:00:00.000',
  link: 'https://leekduck.com/events/e/',
  pokemon: [],
  ...over,
});

describe('time-zone wave grouping', () => {
  it('orders waves earliest local time first (Auckland → Americas)', () => {
    const waves = groupHotspotsByOffset(HOTSPOTS, new Date('2026-01-15T12:00:00Z'));

    expect(waves[0].offsetMinutes).toBe(13 * 60);
    expect(waves.at(-1)!.offsetMinutes).toBe(-8 * 60);
    expect(waves.every((w, i) => i === 0 || waves[i - 1].offsetMinutes >= w.offsetMinutes)).toBe(true);

    expect(waves[0].hotspots.map((h) => h.city)).toEqual(['Auckland']);
    expect(waves[0].offsetLabel).toBe('GMT+13');
    expect(waves[0].localTimeLabel).toBe('01:00');
  });

  it('groups hotspots that share a clock and keeps their cities together', () => {
    const waves = groupHotspotsByOffset(HOTSPOTS, new Date('2026-01-15T12:00:00Z'));
    const tokyo = waveWith(waves, 'Tokyo');

    expect(tokyo.offsetMinutes).toBe(9 * 60);
    expect(tokyo.offsetLabel).toBe('GMT+9');
    expect(tokyo.localTimeLabel).toBe('21:00');
    expect(new Set(tokyo.hotspots.map((h) => h.city))).toEqual(new Set(['Nagoya', 'Osaka', 'Seoul', 'Tokyo']));
  });

  it('re-reads offsets at the given instant, so DST transitions change the grouping', () => {
    const winter = groupHotspotsByOffset(HOTSPOTS, new Date('2026-01-15T12:00:00Z'));
    const summer = groupHotspotsByOffset(HOTSPOTS, new Date('2026-07-15T12:00:00Z'));

    expect(waveWith(winter, 'Auckland').offsetMinutes).toBe(13 * 60);
    expect(waveWith(summer, 'Auckland').offsetMinutes).toBe(12 * 60);
    expect(waveWith(winter, 'Sydney').offsetMinutes).toBe(11 * 60);
    expect(waveWith(summer, 'Sydney').offsetMinutes).toBe(10 * 60);
    expect(waveWith(winter, 'New York').offsetMinutes).toBe(-5 * 60);
    expect(waveWith(summer, 'New York').offsetMinutes).toBe(-4 * 60);
    expect(waveWith(winter, 'Pasadena').offsetMinutes).toBe(-8 * 60);
    expect(waveWith(summer, 'Pasadena').offsetMinutes).toBe(-7 * 60);
    expect(waveWith(winter, 'Seville').offsetMinutes).toBe(1 * 60);
    expect(waveWith(summer, 'Seville').offsetMinutes).toBe(2 * 60);
  });
});

describe('timeline entries', () => {
  it('sweeps a local-time event east to west and reports the next wave', () => {
    const now = new Date('2026-11-18T04:30:00Z');
    const [entry] = buildTimelineEntries([ev()], HOTSPOTS, now, 'UTC');

    expect(entry.phase).toBe('upcoming');
    expect(entry.isGlobal).toBe(false);
    expect(entry.startLabel).toBe('18:00');
    expect(entry.endLabel).toBe('19:00');
    expect(entry.startUtcLabel).toBe('18:00 UTC');
    expect(entry.endUtcLabel).toBe('19:00 UTC');

    const auckland = entry.waves.find((w) => w.cities.includes('Auckland'))!;
    expect(auckland.localStartLabel).toBe('18:00');
    expect(auckland.phase).toBe('upcoming');
    expect(auckland.secondsUntil).toBe(30 * 60);
    expect(entry.nextWave).toEqual({
      offsetLabel: 'GMT+13',
      cities: ['Auckland'],
      secondsUntil: 30 * 60,
    });
  });

  it('marks eastern waves live while western waves stay upcoming', () => {
    const now = new Date('2026-11-18T07:30:00Z'); // 18:30 Auckland, 18:30 Sydney
    const [entry] = buildTimelineEntries([ev()], HOTSPOTS, now, 'UTC');

    const auckland = entry.waves.find((w) => w.cities.includes('Auckland'))!;
    const sydney = entry.waves.find((w) => w.cities.includes('Sydney'))!;
    const tokyo = entry.waves.find((w) => w.cities.includes('Tokyo'))!;

    expect(auckland.phase).toBe('ended');
    expect(sydney.phase).toBe('live');
    expect(tokyo.phase).toBe('upcoming');
    expect(tokyo.secondsUntil).toBe(90 * 60);
    expect(entry.nextWave?.offsetLabel).toBe('GMT+9');
    expect(entry.nextWave?.cities).toContain('Tokyo');
    expect(entry.nextWave?.secondsUntil).toBe(90 * 60);
  });

  it('keeps a local-time event in `elsewhere` while it still runs further west', () => {
    const now = new Date('2026-11-18T20:00:00Z'); // 18:00 UTC has passed; New York has not
    const [entry] = buildTimelineEntries([ev()], HOTSPOTS, now, 'UTC');

    expect(entry.phase).toBe('elsewhere');
    expect(entry.waves.find((w) => w.cities.includes('New York'))!.phase).toBe('upcoming');
    // São Paulo (UTC−3) opens before New York (UTC−5).
    expect(entry.nextWave?.offsetLabel).toBe('GMT-3');
    expect(entry.nextWave?.cities).toContain('São Paulo');
    expect(entry.nextWave?.secondsUntil).toBe(60 * 60);
  });

  it('activates every wave at once for a global UTC event', () => {
    const global = ev({
      id: 'g',
      kind: 'event',
      name: 'Global Event',
      start: '2026-11-18T12:00:00.000Z',
      end: '2026-11-18T14:00:00.000Z',
    });
    const [entry] = buildTimelineEntries([global], HOTSPOTS, new Date('2026-11-18T13:00:00Z'), 'Asia/Seoul');

    expect(entry.isGlobal).toBe(true);
    expect(entry.phase).toBe('live');
    expect(entry.startLabel).toBe('21:00');
    expect(entry.endLabel).toBe('23:00');
    expect(entry.startUtcLabel).toBe('12:00 UTC');
    expect(entry.waves.every((w) => w.phase === 'live' && w.startsAt === entry.startsAt)).toBe(true);
    expect(entry.nextWave).toBeUndefined();
  });

  it('filters by kind, always drops raid-bosses, and applies the 14-day horizon', () => {
    const now = new Date('2026-11-18T04:00:00Z');
    const events: GoEvent[] = [
      ev({ id: 'rh' }),
      ev({ id: 'sp', kind: 'spotlight' }),
      ev({
        id: 'boss',
        kind: 'raid-bosses',
        start: '2026-11-01T00:00:00.000Z',
        end: '2026-12-01T00:00:00.000Z',
      }),
      ev({ id: 'far', start: '2026-12-10T18:00:00.000', end: '2026-12-10T19:00:00.000' }),
      ev({ id: 'done', start: '2026-11-10T18:00:00.000', end: '2026-11-10T19:00:00.000' }),
    ];

    const all = buildTimelineEntries(events, HOTSPOTS, now, 'UTC');
    expect(all.map((e) => e.event.id).sort()).toEqual(['rh', 'sp']);

    expect(buildTimelineEntries(events, HOTSPOTS, now, 'UTC', 'raid-hour').map((e) => e.event.id)).toEqual(['rh']);
    expect(buildTimelineEntries(events, HOTSPOTS, now, 'UTC', 'raid-bosses')).toEqual([]);
    expect(buildTimelineEntries([], HOTSPOTS, now, 'UTC')).toEqual([]);
  });

  it('handles an empty hotspot list without inventing waves', () => {
    const [entry] = buildTimelineEntries([ev()], [], new Date('2026-11-18T04:30:00Z'), 'UTC');
    expect(entry.waves).toEqual([]);
    expect(entry.nextWave).toBeUndefined();
  });
});

describe('24-hour hotspot window model', () => {
  const seoul = spot('seoul-city-hall');
  // Wed 2026-11-18 18:30 KST.
  const evening = new Date('2026-11-18T09:30:00Z');

  it('describes the local day, current minute and estimate bands', () => {
    const model = buildDayWindows(seoul, evening, [ev()]);

    expect(model.localYmd).toBe('2026-11-18');
    expect(model.currentMinute).toBe(18 * 60 + 30);
    expect(model.offsetLabel).toBe('GMT+9');
    expect(model.estimatedPeak).toEqual(ESTIMATED_PEAK);
    expect(model.estimatedEvening).toEqual(ESTIMATED_EVENING);
    expect(model.estimatedPeak).toEqual({ startMinute: 660, endMinute: 1200 });
    expect(model.estimatedEvening).toEqual({ startMinute: 1080, endMinute: 1140 });
    expect(model.isModelOnly).toBe(true);
  });

  it('overlays an active Raid Hour and counts it down as live', () => {
    const model = buildDayWindows(seoul, evening, [ev()]);
    const win = model.scheduledEvents[0];

    expect(model.scheduledEvents).toHaveLength(1);
    expect(win).toMatchObject({
      id: 'e',
      kind: 'raid-hour',
      startMinute: 1080,
      endMinute: 1140,
      startLabel: '18:00',
      endLabel: '19:00',
      isLive: true,
    });
    expect(model.nextScheduledEvent).toEqual({
      name: 'Test Event',
      kind: 'raid-hour',
      startsAtMs: instantIn('2026-11-18T18:00:00.000', seoul.timeZone),
      secondsUntil: 0,
    });
  });

  it('places a finished Raid Day and an upcoming event correctly', () => {
    const raidDay = ev({
      id: 'rd',
      kind: 'raid-day',
      start: '2026-11-18T10:00:00.000',
      end: '2026-11-18T18:00:00.000',
    });
    const model = buildDayWindows(seoul, evening, [raidDay]);

    expect(model.scheduledEvents[0]).toMatchObject({
      kind: 'raid-day',
      startMinute: 600,
      endMinute: 1080,
      startLabel: '10:00',
      endLabel: '18:00',
      isLive: false,
    });

    const tomorrow = ev({
      id: 'sp',
      kind: 'spotlight',
      start: '2026-11-19T18:00:00.000',
      end: '2026-11-19T19:00:00.000',
    });
    const nextDay = buildDayWindows(seoul, evening, [tomorrow]);

    expect(nextDay.scheduledEvents).toEqual([]);
    expect(nextDay.nextScheduledEvent).toEqual({
      name: 'Test Event',
      kind: 'spotlight',
      startsAtMs: instantIn(tomorrow.start, seoul.timeZone),
      secondsUntil: 23.5 * 3600,
    });
  });

  it('converts a global UTC event into the hotspot local day', () => {
    const global = ev({
      id: 'g',
      kind: 'event',
      start: '2026-11-18T12:00:00.000Z',
      end: '2026-11-18T14:00:00.000Z',
    });
    const model = buildDayWindows(seoul, evening, [global]);

    expect(model.scheduledEvents[0]).toMatchObject({
      startMinute: 21 * 60,
      endMinute: 23 * 60,
      startLabel: '21:00',
      endLabel: '23:00',
      isLive: false,
    });
    expect(model.nextScheduledEvent?.secondsUntil).toBe(2.5 * 3600);
  });

  it('clips a multi-day event to midnight boundaries', () => {
    const long = ev({
      id: 'long',
      kind: 'event',
      start: '2026-11-15T00:00:00.000',
      end: '2026-11-20T23:59:00.000',
    });
    const model = buildDayWindows(seoul, evening, [long]);

    expect(model.scheduledEvents[0]).toMatchObject({
      startMinute: 0,
      endMinute: 1440,
      startLabel: '00:00',
      endLabel: '24:00',
      isLive: true,
    });
  });

  it('uses the hotspot local date, not the visitor date, at the date line', () => {
    const auckland = spot('auckland-aotea-square');
    const now = new Date('2026-11-18T12:00:00Z'); // 01:00 on 19 Nov in Auckland (NZDT)
    const next = ev({
      id: 'next',
      start: '2026-11-19T18:00:00.000',
      end: '2026-11-19T19:00:00.000',
    });
    const previous = ev({
      id: 'prev',
      start: '2026-11-18T18:00:00.000',
      end: '2026-11-18T19:00:00.000',
    });

    const today = buildDayWindows(auckland, now, [next, previous]);
    expect(today.localYmd).toBe('2026-11-19');
    expect(today.currentMinute).toBe(60);
    expect(today.scheduledEvents.map((e) => e.id)).toEqual(['next']);
    expect(today.scheduledEvents[0].startMinute).toBe(1080);
  });

  it('ignores boss rotations and tolerates a missing feed', () => {
    const boss = ev({
      id: 'boss',
      kind: 'raid-bosses',
      start: '2026-11-01T00:00:00.000Z',
      end: '2026-12-01T00:00:00.000Z',
    });
    const withBoss = buildDayWindows(seoul, evening, [boss]);
    expect(withBoss.scheduledEvents).toEqual([]);
    expect(withBoss.nextScheduledEvent).toBeNull();

    for (const feed of [null, [] as GoEvent[]]) {
      const empty = buildDayWindows(seoul, evening, feed);
      expect(empty.scheduledEvents).toEqual([]);
      expect(empty.nextScheduledEvent).toBeNull();
      expect(empty.isModelOnly).toBe(true);
    }
  });
});
