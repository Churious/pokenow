import type { Hotspot } from '../types';
import { useI18n } from '../i18n';
import { instantIn, type GoEvent } from '../lib/schedule';
import { formatClockShort, getLocalClock } from '../lib/time';
import { buildDayWindows } from '../lib/timeline';

const MINUTES_PER_DAY = 24 * 60;

/** "HH:MM" of an instant in a zone. */
function clockIn(ms: number, timeZone: string): string {
  return formatClockShort(getLocalClock(new Date(ms), timeZone));
}

const pct = (minute: number): string => `${(minute / MINUTES_PER_DAY) * 100}%`;

const AXIS = ['00:00', '06:00', '12:00', '18:00', '24:00'];

interface Props {
  hotspot: Hotspot;
  now: Date;
  events: readonly GoEvent[] | null;
  visitorZone: string;
}

/**
 * One hotspot's local day as a 24-hour strip:
 *  - emerald = 11:00–20:00 local-time peak estimate,
 *  - amber  = 18:00–19:00 local-time evening estimate,
 *  - orange = a real scheduled event window from the feed (clipped to the day),
 *  - ink    = now.
 *
 * There are no activity curves or crowd numbers: PokeNow does not measure live
 * player volume, and the model says so in the note.
 */
export function HotspotWindowBar({ hotspot, now, events, visitorZone }: Props) {
  const { dur, weekday } = useI18n();
  const model = buildDayWindows(hotspot, now, events);

  const localNow = clockIn(now.getTime(), hotspot.timeZone);
  const scheduledWithout = [...model.scheduledEvents].sort(
    (a, b) => Number(b.isLive) - Number(a.isLive) || a.startMinute - b.startMinute,
  );
  const focus = scheduledWithout[0];

  const focusStart = focus ? focus.startsAtMs : instantIn(`${model.localYmd}T18:00:00.000`, hotspot.timeZone);
  const focusEnd = focus ? focus.endsAtMs : instantIn(`${model.localYmd}T19:00:00.000`, hotspot.timeZone);
  const localRange = focus ? `${focus.startLabel}–${focus.endLabel}` : '18:00–19:00';
  const visitorRange = `${clockIn(focusStart, visitorZone)}–${clockIn(focusEnd, visitorZone)}`;

  const eventSummary =
    model.scheduledEvents.length > 0
      ? model.scheduledEvents.map((e) => `${e.name} ${e.startLabel}–${e.endLabel}`).join('; ')
      : 'No scheduled event today';

  const peak = model.estimatedPeak;
  const evening = model.estimatedEvening;

  return (
    <section aria-label={`${hotspot.city} local-day window`} className="w-full">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-semibold text-ink">Local-day window</p>
        <p className="text-xs text-dim">
          {model.offsetLabel} · {localNow} local · {weekday(now, hotspot.timeZone)}
        </p>
      </div>

      <div
        className="relative mt-2 h-9 w-full overflow-hidden rounded border border-rule bg-deck"
        role="img"
        aria-label={
          `24-hour local window for ${hotspot.city}. ` +
          `Peak estimate 11:00 to 20:00, evening estimate 18:00 to 19:00. ${eventSummary}.`
        }
      >
        <div
          className="absolute inset-y-0 border-x border-peak/60 bg-peak/30"
          style={{ left: pct(peak.startMinute), width: pct(peak.endMinute - peak.startMinute) }}
        />
        <div
          className="absolute inset-y-0 border-x border-gold/70 bg-gold/35"
          style={{ left: pct(evening.startMinute), width: pct(evening.endMinute - evening.startMinute) }}
        />
        {model.scheduledEvents.map((event) => (
          <div
            key={event.id}
            className={`absolute inset-y-1 bg-hot ${event.isLive ? 'opacity-100' : 'opacity-80'}`}
            style={{
              left: pct(event.startMinute),
              width: pct(Math.max(0, event.endMinute - event.startMinute)),
            }}
            title={`${event.name} · ${event.startLabel}–${event.endLabel} local`}
          />
        ))}
        <div
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink"
          style={{ left: pct(model.currentMinute) }}
          aria-hidden
        />
      </div>

      <div className="mt-1 grid grid-cols-5 text-[10px] text-faint">
        {AXIS.map((label, i) => (
          <span key={label} className={i === 0 ? 'text-left' : i === AXIS.length - 1 ? 'text-right' : 'text-center'}>
            {label}
          </span>
        ))}
      </div>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-dim">
        <li className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm border border-peak/60 bg-peak/30" aria-hidden />
          Peak estimate 11:00–20:00
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm border border-gold/70 bg-gold/35" aria-hidden />
          Evening 18:00–19:00
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-hot" aria-hidden />
          Scheduled event
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-0.5 bg-ink" aria-hidden />
          Now
        </li>
      </ul>

      {model.scheduledEvents.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
          {model.scheduledEvents.map((event) => (
            <li key={event.id} className={event.isLive ? 'font-medium text-gold' : 'text-dim'}>
              {event.startLabel}–{event.endLabel} · {event.name}
              {event.isLive ? ' · live' : ''}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-1 text-xs text-dim">
        {localRange} local = <span className="text-ink">{visitorRange}</span> your time
      </p>

      {model.nextScheduledEvent && (
        <p className="mt-0.5 text-xs text-dim">
          Next event: <span className="text-ink">{model.nextScheduledEvent.name}</span>{' '}
          {model.nextScheduledEvent.secondsUntil === 0
            ? 'is live now'
            : `in ${dur(model.nextScheduledEvent.secondsUntil)}`}
        </p>
      )}

      <p className="mt-1 text-[11px] text-faint">
        Schedule &amp; local-time window model — not measured live player activity.
      </p>
    </section>
  );
}
