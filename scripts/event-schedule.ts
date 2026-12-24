/**
 * Build-time event schedule for the static /events page.
 *
 * The live app reads the community feed in the browser, so search engines only
 * ever saw an explanation of the feed, never the dates people search for ("raid
 * hour this week"). At build time we read the same feed once and render the next
 * few weeks of hourly events as plain HTML. A daily scheduled deploy keeps it
 * current. If the feed can't be read, the page simply keeps its old text — a
 * build never fails because of it.
 */

import type { GoEvent, GoEventKind } from '../src/lib/schedule.ts';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The event kinds people plan a session around; long multi-week events are left to the app. */
const LABELS: Partial<Record<GoEventKind, string>> = {
  'raid-hour': 'Raid Hour',
  spotlight: 'Spotlight Hour',
  'community-day': 'Community Day',
  'raid-day': 'Raid Day',
};

const HOUR = 3_600_000;
const isUtc = (s: string) => s.endsWith('Z');
/** A feed time read as if it were UTC (local wall-clock events have no zone). */
const asUtc = (s: string) => Date.parse(isUtc(s) ? s : `${s.replace(/\.\d+$/, '')}Z`);
/** When an event is over in every zone: a wall-clock end still lies ahead at UTC−12. */
const endsEverywhere = (e: GoEvent) => asUtc(e.end) + (isUtc(e.end) ? 0 : 12 * HOUR);

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Wed 18 Nov 2026" from the feed's own calendar date (spelled out, so ICU versions can't change it). */
export function formatEventDate(s: string): string {
  const d = new Date(asUtc(s));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export const formatEventTime = (e: GoEvent) =>
  `${e.start.slice(11, 16)}–${e.end.slice(11, 16)} ${isUtc(e.start) ? 'UTC' : 'local time'}`;

/** Hourly events that are not over everywhere and start within `days`, soonest first. */
export function upcomingScheduled(events: readonly GoEvent[], now: Date, days = 35): GoEvent[] {
  const t = now.getTime();
  const horizon = t + days * 24 * HOUR;
  return events
    .filter((e) => LABELS[e.kind] && endsEverywhere(e) > t && asUtc(e.start) <= horizon)
    .sort((a, b) => asUtc(a.start) - asUtc(b.start) || a.name.localeCompare(b.name));
}

/** "Raid Hour: Mega Latios Raid Hour" reads badly; keep the label only when the name lacks it. */
function title(e: GoEvent): string {
  const label = LABELS[e.kind] ?? '';
  return e.name.toLowerCase().includes(label.toLowerCase()) ? e.name : `${label}: ${e.name}`;
}

export function upcomingEventsHtml(events: readonly GoEvent[], now: Date): string {
  const list = upcomingScheduled(events, now);
  if (list.length === 0) return '';
  const built = now.toISOString().slice(0, 10);
  const items = list
    .map(
      (e) =>
        `<li><strong>${esc(formatEventDate(e.start))} · ${esc(formatEventTime(e))}</strong> — ${esc(title(e))}${
          e.bonus ? ` <span class="dim">(${esc(e.bonus)})</span>` : ''
        }</li>`,
    )
    .join('');
  return [
    '<h2>Upcoming Raid Hours, Spotlight Hours and Community Days</h2>',
    `<p class="meta">From the unofficial community calendar (Leek Duck, via ScrapedDuck), updated ${esc(
      built,
    )}. “Local time” events start at that clock time in every time zone in turn, so an 18:00 Raid Hour reaches Auckland first and Hawaii last. Check the official news before you plan around a date.</p>`,
    `<ul>${items}</ul>`,
  ].join('');
}

/** Title and description for the events page that name the next Raid Hour, when there is one. */
export function eventsPageMeta(events: readonly GoEvent[], now: Date): { title: string; description: string } | null {
  const list = upcomingScheduled(events, now);
  if (list.length === 0) return null;
  const raid = list.find((e) => e.kind === 'raid-hour');
  const spotlight = list.find((e) => e.kind === 'spotlight');
  const parts = [
    raid ? `Next Raid Hour: ${raid.name.replace(/\s*Raid Hour$/i, '')}, ${formatEventDate(raid.start)}, ${formatEventTime(raid)}.` : '',
    spotlight
      ? `Next Spotlight Hour: ${spotlight.name.replace(/\s*Spotlight Hour$/i, '')}, ${formatEventDate(spotlight.start)}.`
      : '',
    'Upcoming Community Days and Raid Days in your local time.',
  ].filter(Boolean);
  return {
    title: 'Pokémon GO Raid Hour & Spotlight Hour schedule this week | PokeNow',
    description: parts.join(' ').slice(0, 300),
  };
}
