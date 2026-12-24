import { describe, expect, it } from 'vitest';
import fixture from '../src/lib/__fixtures__/scrapedduck-events.json';
import { parseFeed } from '../src/lib/schedule.ts';
import { eventsPageMeta, formatEventDate, formatEventTime, upcomingEventsHtml, upcomingScheduled } from './event-schedule.ts';

const EVENTS = parseFeed(fixture);
/** Tuesday 17 Nov 2026, 12:00 UTC: the fixture's Raid Hour on the 18th is next. */
const NOW = new Date('2026-11-17T12:00:00Z');

describe('build-time event schedule', () => {
  it('lists hourly events soonest first and leaves multi-week events to the app', () => {
    const list = upcomingScheduled(EVENTS, NOW);
    expect(list.map((e) => e.kind)).toEqual(['raid-hour', 'spotlight', 'community-day', 'raid-hour', 'spotlight']);
    expect(list[0].name).toBe('Cresselia and Darkrai Raid Hour');
  });

  it('keeps a local-time event until it is over at UTC−12, then drops it', () => {
    // 18:00–19:00 local on the 18th ends at UTC−12 on the 19th, 07:00 UTC.
    expect(upcomingScheduled(EVENTS, new Date('2026-11-19T06:59:00Z'))[0].kind).toBe('raid-hour');
    expect(upcomingScheduled(EVENTS, new Date('2026-11-19T07:01:00Z'))[0].kind).toBe('spotlight');
  });

  it('formats dates and local times without shifting them to a zone', () => {
    const [raid] = upcomingScheduled(EVENTS, NOW);
    expect(formatEventDate(raid.start)).toBe('Wed 18 Nov 2026');
    expect(formatEventTime(raid)).toBe('18:00–19:00 local time');
  });

  it('renders crawlable HTML with the bonus and without doubled labels', () => {
    const html = upcomingEventsHtml(EVENTS, NOW);
    expect(html).toContain('<h2>Upcoming Raid Hours, Spotlight Hours and Community Days</h2>');
    expect(html).toContain('<strong>Wed 18 Nov 2026 · 18:00–19:00 local time</strong> — Cresselia and Darkrai Raid Hour');
    expect(html).toContain('(2× Catch Candy)');
    expect(html).not.toContain('Raid Hour: Cresselia');
    expect(html).toContain('updated 2026-11-17');
  });

  it('names the next Raid Hour in the page description', () => {
    const meta = eventsPageMeta(EVENTS, NOW);
    expect(meta?.title).toContain('Raid Hour & Spotlight Hour schedule');
    expect(meta?.description).toContain('Next Raid Hour: Cresselia and Darkrai, Wed 18 Nov 2026, 18:00–19:00 local time.');
    expect(meta?.description).toContain('Next Spotlight Hour: Grookey, Scorbunny, and Sobble, Thu 19 Nov 2026.');
  });

  it('says nothing when there is nothing to list', () => {
    expect(upcomingEventsHtml([], NOW)).toBe('');
    expect(eventsPageMeta([], NOW)).toBeNull();
    expect(upcomingEventsHtml(EVENTS, new Date('2027-06-01T00:00:00Z'))).toBe('');
  });
});
