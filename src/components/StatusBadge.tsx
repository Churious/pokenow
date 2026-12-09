import type { ScoredHotspot } from '../types';
import { useI18n } from '../i18n';
import type { Messages } from '../i18n/types';

/** Localized name of the event inside the golden window (feed titles are shown as published). */
export function eventName(t: Messages, label: string | null): string {
  if (label === 'Raid Hour') return t.status.raidHour;
  if (label === 'Spotlight Hour') return t.status.spotlightHour;
  if (!label || label === 'Golden Time') return t.status.goldenHour;
  return label;
}

/** Status of a spot right now: Raid Hour / Spotlight Hour / Golden hour, Peak window, or Quiet. */
export function StatusMark({ scored }: { scored: ScoredHotspot }) {
  const { t } = useI18n();
  if (scored.status === 'raid-hour') {
    // A plain 18:00–19:00 window is a local-time estimate. Only a feed-confirmed
    // event is called a Raid Hour / Spotlight Hour / Raid Day / Community Day.
    const estimated = scored.tier === 'golden' && scored.isScheduledEvent === false;
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-gold">
        <span aria-hidden className="size-2 shrink-0 rotate-45 bg-gold" />
        {eventName(t, scored.eventLabel)}
        {estimated && <span className="font-normal text-dim">· local-time estimate</span>}
      </span>
    );
  }
  if (scored.status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-peak">
        <span aria-hidden className="size-2 shrink-0 rounded-full bg-peak" />
        {t.status.peak}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-dim">
      <span aria-hidden className="size-2 shrink-0 rounded-full border border-faint" />
      {t.status.quiet}
    </span>
  );
}
