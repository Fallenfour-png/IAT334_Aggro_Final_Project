import { daysFromToday, MONTHS_LONG, parseDate } from '../../lib/dates';
import { goalCurrent, goalSortDate, goalStatus } from '../../state/selectors';
import type { AppState, Goal, GoalStatus } from '../../state/types';
import { joinMeta } from '../../lib/meta';

/** Figma Planner v5 legend: Goals, Events, Funds (milestones are no longer on Plan). */
export type CalKind = 'goal' | 'event' | 'fund';

export const CAL_KINDS: { kind: CalKind; label: string; color: string }[] = [
  { kind: 'goal', label: 'Goals', color: '#54d1ff' },
  { kind: 'event', label: 'Events', color: '#fb8200' },
  { kind: 'fund', label: 'Funds', color: '#1e8e5a' },
];

export const KIND_COLOR: Record<CalKind, string> = Object.fromEntries(CAL_KINDS.map((k) => [k.kind, k.color])) as Record<CalKind, string>;

export interface CalItem {
  date: string;
  kind: CalKind;
  label: string;
  /** Second line, e.g. "Online   Aug 12–19". */
  sub: string;
  refId: string;
}

const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Aug 12–19" / "Aug 29–Sep 1" / "Sep 18" */
export function shortRange(start: string, end?: string): string {
  const a = parseDate(start);
  const head = `${MON3[a.getUTCMonth()]} ${a.getUTCDate()}`;
  if (!end || end === start) return head;
  const b = parseDate(end);
  return a.getUTCMonth() === b.getUTCMonth() ? `${head}–${b.getUTCDate()}` : `${head}–${MON3[b.getUTCMonth()]} ${b.getUTCDate()}`;
}

const ORDER: Record<CalKind, number> = { goal: 0, event: 1, fund: 2 };

/** Everything that shows on the Plan calendar, driven by the live data. */
export function calendarItems(state: AppState): CalItem[] {
  const items: CalItem[] = [
    // Goals without a due date (optional in v5) don't go on the calendar.
    ...state.goals
      .filter((g): g is Goal & { due: string } => !g.completedAt && !!g.due)
      .map((g) => ({
        date: g.due,
        kind: 'goal' as const,
        label: g.title,
        sub: `${goalCurrent(state, g).toLocaleString('en-US')} / ${g.target.toLocaleString('en-US')}`,
        refId: g.id,
      })),
    ...state.events
      .filter((e) => e.saved)
      .map((e) => ({ date: e.start, kind: 'event' as const, label: e.name, sub: joinMeta(e.where, shortRange(e.start, e.end)), refId: e.id })),
    // Every fund in Plan's "Funds" list shows on the calendar.
    ...state.funds
      .filter((f) => f.listed || f.saved)
      .map((f) => ({ date: f.deadline, kind: 'fund' as const, label: f.title, sub: joinMeta(orgName(f.org), dueLabel(f.deadline, 'Due')), refId: f.id })),
  ];
  return items.sort((a, b) => a.date.localeCompare(b.date) || ORDER[a.kind] - ORDER[b.kind]);
}

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THUR', 'FRI', 'SAT'];
const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "WED, AUG 12" */
export function dayHeading(iso: string): string {
  const d = parseDate(iso);
  return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** "Wednesday, Aug 12, 2026" */
export function longDate(iso: string): string {
  const d = parseDate(iso);
  const m = MONTHS_LONG[d.getUTCMonth()].slice(0, 3);
  return `${WEEKDAYS_LONG[d.getUTCDay()]}, ${m} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "Aug 12, 2026" */
export function mediumDate(iso: string): string {
  const d = parseDate(iso);
  return `${MONTHS_LONG[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "Aug 12–19, 2026" / "Aug 29 – Sep 1, 2026" / "Sep 18, 2026" (same format as the Home rows) */
export function dateRange(start: string, end?: string): string {
  if (!end) return mediumDate(start);
  const a = parseDate(start);
  const b = parseDate(end);
  const am = MONTHS_LONG[a.getUTCMonth()].slice(0, 3);
  const bm = MONTHS_LONG[b.getUTCMonth()].slice(0, 3);
  return a.getUTCMonth() === b.getUTCMonth()
    ? `${am} ${a.getUTCDate()}–${b.getUTCDate()}, ${b.getUTCFullYear()}`
    : `${am} ${a.getUTCDate()} – ${bm} ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
}

/** Organizer as people write it ("DIGIBC" in the catalog reads "DigiBC"). */
export function orgName(org: string): string {
  return org === 'DIGIBC' ? 'DigiBC' : org;
}

export type Urgency = 'soon' | 'near' | 'later' | 'past';

export function urgency(iso: string): Urgency {
  const d = daysFromToday(iso);
  if (d < 0) return 'past';
  if (d <= 7) return 'soon';
  if (d <= 14) return 'near';
  return 'later';
}

export function dueLabel(iso: string, verb: 'Due' | 'Starts'): string {
  const d = daysFromToday(iso);
  if (d < 0) return verb === 'Due' ? 'Closed' : 'Ended';
  if (d === 0) return `${verb} today`;
  return `${verb} in ${d} day${d === 1 ? '' : 's'}`;
}

export interface NextUp {
  kind: 'event' | 'fund';
  id: string;
  name: string;
  date: string;
}

/** Planner v5 hero "NEXT UP": the nearest listed event (by start) or fund (by deadline) from today on. */
export function nextUp(state: AppState): NextUp | undefined {
  const items: NextUp[] = [
    ...state.events.filter((e) => e.listed).map((e) => ({ kind: 'event' as const, id: e.id, name: e.name, date: e.start })),
    ...state.funds.filter((f) => f.listed).map((f) => ({ kind: 'fund' as const, id: f.id, name: f.title, date: f.deadline })),
  ];
  return items.filter((i) => daysFromToday(i.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))[0];
}

/** Planner v5 hero "GOAL PROGRESS": the 3 nearest goals that aren't completed yet (goals without a date come last). */
export function progressGoals(state: AppState): Goal[] {
  return state.goals
    .filter((g) => goalStatus(state, g) !== 'Completed')
    .sort((a, b) => goalSortDate(state, a).localeCompare(goalSortDate(state, b)))
    .slice(0, 3);
}


/** Bar fill modifier matching Home: green when completed, orange when behind, purple otherwise. */
export function barTone(status: GoalStatus): string {
  return status === 'Completed' ? 'is-completed' : status === 'Behind' ? 'is-behind' : '';
}
