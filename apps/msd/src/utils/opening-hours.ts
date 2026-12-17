import { formatTime12h } from './format';

const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export type OpeningHoursInput = Partial<Record<(typeof DAY_ORDER)[number], { open?: boolean; start?: string; end?: string } | undefined>>;

export interface HoursGroup {
  /** "Tue – Sun", or one day ("Mon"). */
  days: string;
  /** "10:30 AM – 8:30 PM", or the closed label. */
  time: string;
}

/**
 * Folds a week of opening hours into short lines: neighbouring days with the same hours become
 * one range ("Tue – Sun · 10:30 AM – 8:30 PM"). Days are named by the first three letters of the
 * given labels, so the caller owns the wording.
 */
export function groupOpeningHours(hours: OpeningHoursInput, dayLabels: Record<string, string>, closedLabel: string): HoursGroup[] {
  const short = (day: string) => (dayLabels[day] ?? day).slice(0, 3);
  const timeOf = (day: (typeof DAY_ORDER)[number]) => {
    const h = hours[day];
    return h?.open && h.start && h.end ? `${formatTime12h(h.start)} – ${formatTime12h(h.end)}` : closedLabel;
  };
  const groups: { first: string; last: string; time: string }[] = [];
  for (const day of DAY_ORDER) {
    const time = timeOf(day);
    const current = groups[groups.length - 1];
    if (current && current.time === time) current.last = day;
    else groups.push({ first: day, last: day, time });
  }
  return groups.map((g) => ({ days: g.first === g.last ? short(g.first) : `${short(g.first)} – ${short(g.last)}`, time: g.time }));
}
