import { addDays, daysBetween, parseDate, TODAY } from '../../lib/dates';
import { funnelFor } from '../../state/selectors';
import type { AppState, Touchpoint } from '../../state/types';

/** Series colours from the Figma graph / filter menu. */
export const SERIES = {
  touchpoints: '#464646',
  wishlists: '#567ee3',
  members: '#bc86d5',
  traffic: '#e2e5ea',
} as const;

export type Timeframe = 'Last 7 days' | 'Last 28 days' | 'Last 60 days' | 'Last 365 days' | 'Custom';
export const TIMEFRAMES: Timeframe[] = ['Last 7 days', 'Last 28 days', 'Last 60 days', 'Last 365 days', 'Custom'];

/** Filter menu items. TikTok / YouTube / Events / Press are touchpoint sources (dark squares). */
export const FILTERS = [
  { id: 'wishlists', label: 'Steam Wishlists', color: SERIES.wishlists },
  { id: 'members', label: 'Discord Members', color: SERIES.members },
  { id: 'tiktok', label: 'Tiktok', color: SERIES.touchpoints },
  { id: 'youtube', label: 'YouTube', color: SERIES.touchpoints },
  { id: 'events', label: 'Events', color: SERIES.touchpoints },
  { id: 'press', label: 'Press', color: SERIES.touchpoints },
] as const;
export type FilterId = (typeof FILTERS)[number]['id'];

/** Columns never go above 16 squares (Figma's axis height). */
export const MAX_SQUARES = 16;
/** Traffic is ~50x larger than wishlists, so one traffic square counts 50x the unit. */
export const TRAFFIC_SCALE = 50;

export interface Bucket {
  start: string;
  label: string;
  sub: string;
  tp: number;
  /** The touchpoints posted in this slot (the dark square's hover card). */
  tps: Touchpoint[];
  wl: number;
  dm: number;
  tt: number;
}

function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function dateLabel(iso: string, withYear = true): string {
  const d = parseDate(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${withYear ? `, ${d.getUTCFullYear()}` : ''}`;
}

const HOURS = ['12AM', '4AM', '8AM', '12PM', '4PM', '8PM', '12AM'];

function connected(state: AppState, id: string): boolean {
  return state.connections.some((c) => c.id === id && c.connected);
}

function kpiDelta(state: AppState, id: string, days: number): number {
  const k = state.kpis.find((x) => x.id === id);
  return k && connected(state, id) ? Math.round((k.delta7 * days) / 7) : 0;
}

/**
 * Totals for a timeframe, from the same live data the Home dashboard uses:
 * KPI deltas for wishlists / members, the Home conversion funnel for traffic,
 * and the real touchpoints for touchpoint counts.
 */
export function totals(state: AppState, days: number) {
  const live = state.connections.some((c) => c.connected) && state.touchpoints.length > 0;
  // Gains only count from the campaign start (a 365-day range can't add more than the campaign has).
  const span = Math.min(days, Math.max(1, daysBetween(state.project?.campaignStart ?? TODAY, TODAY)));
  const since = addDays(TODAY, -days);
  const kpi = (id: string) => (connected(state, id) ? state.kpis.find((k) => k.id === id)?.value ?? 0 : 0);
  return {
    tp: state.touchpoints.filter((t) => t.date >= since).length,
    wl: kpiDelta(state, 'steam', span),
    wlTotal: kpi('steam'),
    dm: kpiDelta(state, 'discord', span),
    dmTotal: kpi('discord'),
    impressions: live ? funnelFor(state, span).impressions : 0,
    clicks: live ? funnelFor(state, span).clicks : 0,
    span,
  };
}

/** Splits `total` across buckets by weight, keeping the exact sum. */
function distribute(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map(Math.floor);
  let rest = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0; rest > 0 && k < order.length; k++, rest--) out[order[k][1]]++;
  return out;
}

/** 7 days = 4-hour buckets; longer ranges = 1 bucket per day. */
export function buckets(state: AppState, days: number): Bucket[] {
  const r = rand(days * 7919);
  const t = totals(state, days);
  const start = addDays(TODAY, -days);
  const hourly = days <= 7;
  const tpDays = new Set(state.touchpoints.map((p) => p.date));
  const slots: { start: string; sub: string; w: number; h: number }[] = [];
  for (let d = 0; d <= days; d++) {
    const iso = addDays(start, d);
    const boost = tpDays.has(iso) ? 1.7 : 1;
    if (hourly) {
      for (let h = 0; h < 6; h++) {
        const wave = 0.45 + 0.55 * Math.sin(((h + 0.5) / 6) * Math.PI);
        slots.push({ start: iso, sub: `${HOURS[h]} - ${HOURS[h + 1]}`, w: wave * boost * (0.6 + r() * 0.8), h });
      }
    } else {
      slots.push({ start: iso, sub: 'All day', w: boost * (0.6 + r() * 0.8), h: -1 });
    }
  }
  const w = slots.map((s) => s.w);
  const wl = distribute(t.wl, w);
  const dm = distribute(t.dm, w.map((x, i) => x * (0.5 + ((i * 7) % 5) / 5)));
  const tt = distribute(t.clicks, w.map((x, i) => x * (0.7 + ((i * 3) % 4) / 6)));
  return slots.map((s, i) => {
    const tps = state.touchpoints.filter((p) => {
      if (p.date !== s.start) return false;
      if (!hourly) return true;
      const hour = p.hoursAgo !== undefined ? Math.max(0, 20 - p.hoursAgo) : 13;
      return Math.floor(hour / 4) === s.h;
    });
    return { start: s.start, label: dateLabel(s.start), sub: s.sub, tp: tps.length, tps, wl: wl[i], dm: dm[i], tt: tt[i] };
  });
}

/** Value of one square for wishlists / members (traffic squares count TRAFFIC_SCALE times this). */
export function squareUnit(data: Bucket[]): number {
  const peak = Math.max(1, ...data.map((b) => b.wl + b.dm + b.tt / TRAFFIC_SCALE + (b.tp ? 1 : 0)));
  const raw = peak / (MAX_SQUARES - 1);
  const nice = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 250, 500, 1000];
  return nice.find((n) => n >= raw) ?? Math.ceil(raw);
}

export interface MetricCardData {
  label: string;
  color: string;
  /** The total (big number). */
  value: string;
  /** Increase or decrease over the selected range, e.g. "+842 last 7 days". */
  change: string;
  tone: 'up' | 'down' | 'flat';
  /** Last updated, e.g. "4h". */
  lu: string;
  series?: keyof typeof SERIES;
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

/** "+842 last 7 days" / "−12 last 7 days" / "0 last 7 days". */
function change(n: number, range: string): Pick<MetricCardData, 'change' | 'tone'> {
  const r = Math.round(n);
  return { change: `${r > 0 ? '+' : r < 0 ? '−' : ''}${fmt(Math.abs(r))} ${range}`, tone: r > 0 ? 'up' : r < 0 ? 'down' : 'flat' };
}

/** Per-day averages compare with the period before (the demo's rate). */
function rate(pct: string, has: boolean, range: string): Pick<MetricCardData, 'change' | 'tone'> {
  return has ? { change: `${pct} ${range}`, tone: pct.startsWith('-') ? 'down' : 'up' } : { change: `0% ${range}`, tone: 'flat' };
}

/** Days since the campaign started (at least the selected range), for running totals. */
function campaignDays(state: AppState, days: number): number {
  return Math.max(days, daysBetween(state.project?.campaignStart ?? TODAY, TODAY));
}

/** Key metrics row: the same numbers as the Home dashboard. Each card: total, change over the range, last updated. */
export function keyMetrics(state: AppState, days: number, range: string): MetricCardData[] {
  const t = totals(state, days);
  const all = totals(state, campaignDays(state, days));
  const lu = (id: string) => state.kpis.find((k) => k.id === id)?.updated ?? '1h';
  return [
    { label: 'Activities', color: SERIES.touchpoints, value: fmt(state.touchpoints.length), ...change(t.tp, range), lu: '10m', series: 'touchpoints' },
    { label: 'Steam Wishlists', color: SERIES.wishlists, value: fmt(t.wlTotal), ...change(t.wl, range), lu: lu('steam'), series: 'wishlists' },
    { label: 'Avg. Wishlists/day', color: SERIES.wishlists, value: fmt(t.wl / t.span), ...rate('+32.5%', t.wl > 0, range), lu: lu('steam'), series: 'wishlists' },
    { label: 'Discord Members', color: SERIES.members, value: fmt(t.dmTotal), ...change(t.dm, range), lu: lu('discord'), series: 'members' },
    { label: 'Steam Traffic', color: SERIES.traffic, value: fmt(all.clicks), ...change(t.clicks, range), lu: '1h', series: 'traffic' },
  ];
}

export interface Section {
  id: string;
  title: string;
  total: string;
  color: string;
  series: keyof typeof SERIES;
  cards: MetricCardData[];
}

/** Where each section's new numbers came from (shares sum to 100%). */
const SOURCES: Record<string, [string, number][]> = {
  sw: [['YouTube', 0.3], ['TikTok', 0.25], ['Discord', 0.15], ['Events', 0.12], ['Press', 0.1], ['Other', 0.08]],
  st: [['YouTube', 0.35], ['Discord', 0.3], ['TikTok', 0.2], ['Events', 0.07], ['Press', 0.05], ['Other', 0.03]],
  dm: [['Steam', 0.32], ['TikTok', 0.24], ['YouTube', 0.18], ['Events', 0.12], ['Press', 0.08], ['Other', 0.06]],
  dt: [['YouTube', 0.31], ['Steam', 0.25], ['TikTok', 0.2], ['Events', 0.12], ['Press', 0.07], ['Other', 0.05]],
};

/**
 * Collapsible metric sections (Figma SW / ST / DM / DT), from the same live numbers.
 * The total card carries the range's change, so there's no separate "New …" card repeating it.
 */
export function sections(state: AppState, days: number, range: string): Section[] {
  const t = totals(state, days);
  const all = totals(state, campaignDays(state, days));
  const mk = (
    id: string,
    title: string,
    color: string,
    series: Section['series'],
    totalLabel: string,
    total: number,
    gained: number,
    perDay: [string, string],
    arrow: string,
  ): Section => ({
    id,
    title,
    color,
    series,
    total: `+${fmt(gained)}`,
    cards: [
      { label: totalLabel, color, value: fmt(total), ...change(gained, range), lu: '10m' },
      { label: perDay[0], color, value: fmt(gained / t.span), ...rate(perDay[1], gained > 0, range), lu: '1h' },
      ...SOURCES[id].map(([src, share]) => ({
        label: `${src} → ${arrow}`,
        color,
        value: fmt(total * share),
        ...change(gained * share, range),
        lu: '30m',
      })),
    ],
  });
  return [
    mk('sw', 'Steam Wishlists', SERIES.wishlists, 'wishlists', 'Total Wishlists', t.wlTotal, t.wl, ['Avg. Wishlists/day', '+32.5%'], 'Wishlist'),
    mk('st', 'Steam Traffic', SERIES.traffic, 'traffic', 'Total Traffic → Steam', all.clicks, t.clicks, ['Avg. Traffic/day', '+12.4%'], 'Steam'),
    mk('dm', 'Discord Members', SERIES.members, 'members', 'Total Discord Members', t.dmTotal, t.dm, ['Avg. Members/day', '+9.1%'], 'Member'),
    mk('dt', 'Discord Traffic', SERIES.traffic, 'traffic', 'Total Traffic → Discord', Math.round(all.clicks * 0.16), Math.round(t.clicks * 0.16), ['Avg. Traffic/day', '+4.3%'], 'Discord'),
  ];
}
