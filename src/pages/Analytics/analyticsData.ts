import { addDays, daysBetween, parseDate, toIso, TODAY } from '../../lib/dates';
import { funnelOf } from '../../state/selectors';
import type { AppState, GoalType, Touchpoint } from '../../state/types';

/** Series colours from the Figma graph / filter legend. */
export const SERIES = {
  touchpoints: '#464646',
  wishlists: '#567ee3',
  members: '#bc86d5',
  traffic: '#e2e5ea',
} as const;

/** Traffic swatch on white chips / tooltips (the graph square colour is too light at 10px). */
export const TRAFFIC_SWATCH = '#9aa2ae';

export type Timeframe = 'Last 7 days' | 'Last 28 days' | 'Last 60 days' | 'Last 365 days' | 'Custom';
export const TIMEFRAMES: Timeframe[] = ['Last 7 days', 'Last 28 days', 'Last 60 days', 'Last 365 days', 'Custom'];
/** Days per preset. Custom's length comes from its Start / End Date (CustomRangeDialog); 14 is only a fallback. */
export const TIMEFRAME_DAYS: Record<Timeframe, number> = {
  'Last 7 days': 7,
  'Last 28 days': 28,
  'Last 60 days': 60,
  'Last 365 days': 365,
  Custom: 14,
};

/* ---------------- Filter legend (under the graph) ---------------- */

/** Touchpoint sources that have their own filter chips (dark squares + their traffic). */
export const TP_SOURCES = [
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'events', label: 'Events' },
  { id: 'press', label: 'Press' },
] as const;
export type TpSource = (typeof TP_SOURCES)[number]['id'];

/** Traffic sources (grey squares). The four touchpoint sources are shared with TP_SOURCES. */
export const TRAFFIC_SOURCES = [
  { id: 'steam', label: 'Steam (Internal)' },
  { id: 'discord', label: 'Discord (Internal)' },
  ...TP_SOURCES,
  { id: 'other', label: 'Other' },
] as const;
export type TrafficSource = (typeof TRAFFIC_SOURCES)[number]['id'];

export type FilterId = 'wishlists' | 'members' | 'tp' | `tp-${TpSource}` | 'tt' | `tt-${TrafficSource}`;

export interface FilterChip {
  id: FilterId;
  label: string;
  color: string;
}

/* ---------------- What's set up: connected apps (+ logged posts for Events / Press) ---------------- */

/**
 * Which parts of Analytics exist yet, based on what the user has set up:
 * - TikTok / YouTube: that app is connected on Connect.
 * - Events / Press: a touchpoint app (TikTok / YouTube) is connected, or a post of that kind exists.
 * - Steam Wishlists (+ Steam Traffic) / Discord Members (+ Discord Traffic): that app is connected.
 * - Traffic from a channel: the channel is present and a conversion point (wishlists or members) is active.
 *   Steam (Internal) / Discord (Internal) need both conversion points; Other needs any.
 */
export interface Presence {
  tp: TpSource[];
  traffic: TrafficSource[];
  wishlists: boolean;
  members: boolean;
  steam: boolean;
  discord: boolean;
  /** At least one touchpoint channel: shows New Touchpoints and New Traffic. */
  anyTp: boolean;
}

export function presence(state: AppState): Presence {
  const on = (id: string) => state.connections.some((c) => c.id === id && c.connected);
  // Events and Press aren't apps: they appear once any touchpoint app (TikTok / YouTube) is
  // connected, or as soon as a post of that kind exists.
  const touchpointApp = on('tiktok') || on('youtube');
  const has: Record<TpSource, boolean> = {
    tiktok: on('tiktok'),
    youtube: on('youtube'),
    events: touchpointApp || state.touchpoints.some((t) => t.kind === 'Event'),
    press: touchpointApp || state.touchpoints.some((t) => t.kind === 'Press'),
  };
  const tp = TP_SOURCES.map((s) => s.id).filter((id) => has[id]);
  const wishlists = on('steam');
  const members = on('discord');
  const conv = wishlists || members;
  // A touchpoint channel brings its traffic as soon as it's connected (total UTM clicks); Steam /
  // Discord split it into "→ Steam" / "→ Discord" once connected. Steam (Internal) and Discord
  // (Internal) need both conversion points.
  const traffic = TRAFFIC_SOURCES.map((s) => s.id).filter((id) => {
    if (id === 'steam' || id === 'discord') return wishlists && members;
    if (id === 'other') return conv || tp.length > 0;
    return tp.includes(id);
  });
  return { tp, traffic, wishlists, members, steam: on('steam'), discord: on('discord'), anyTp: tp.length > 0 };
}

/** The legend rows (Figma), with only the chips that exist yet. Empty rows are dropped. */
export function filterGroups(p: Presence): FilterChip[][] {
  const groups: FilterChip[][] = [
    [
      ...(p.wishlists ? [{ id: 'wishlists' as FilterId, label: 'Steam Wishlists', color: SERIES.wishlists }] : []),
      ...(p.members ? [{ id: 'members' as FilterId, label: 'Discord Members', color: SERIES.members }] : []),
    ],
    p.tp.length
      ? [
          { id: 'tp', label: 'Touchpoints', color: SERIES.touchpoints },
          ...TP_SOURCES.filter((s) => p.tp.includes(s.id)).map((s) => ({ id: `tp-${s.id}` as FilterId, label: s.label, color: SERIES.touchpoints })),
        ]
      : [],
    p.traffic.length
      ? [
          { id: 'tt', label: 'Traffic', color: TRAFFIC_SWATCH },
          ...TRAFFIC_SOURCES.filter((s) => p.traffic.includes(s.id)).map((s) => ({ id: `tt-${s.id}` as FilterId, label: s.label, color: TRAFFIC_SWATCH })),
        ]
      : [],
  ];
  return groups.filter((g) => g.length > 0);
}

/** Master chips and the chips they control: "Touchpoints" → TikTok/YouTube/Events/Press, "Traffic" → every traffic source. */
const FILTER_FAMILIES: { master: FilterId; children: FilterId[] }[] = [
  { master: 'tp', children: TP_SOURCES.map((s) => `tp-${s.id}` as FilterId) },
  { master: 'tt', children: TRAFFIC_SOURCES.map((s) => `tt-${s.id}` as FilterId) },
];

/**
 * Next set of hidden chips after clicking `id`.
 * - Clicking a master ("Touchpoints" / "Traffic") turns it and all of its chips off, or all back on.
 * - Turning a child back on also turns its master back on; turning every shown child off turns the master off.
 * `shown` = the chips currently in the legend (chips that don't exist yet are ignored).
 */
export function toggleFilter(hidden: FilterId[], id: FilterId, shown?: FilterId[]): FilterId[] {
  const set = new Set(hidden);
  const found = FILTER_FAMILIES.find((f) => f.master === id || f.children.includes(id));
  const family = found && shown ? { ...found, children: found.children.filter((c) => shown.includes(c)) } : found;
  if (!family) {
    if (set.has(id)) set.delete(id);
    else set.add(id);
  } else if (id === family.master) {
    const turnOff = !set.has(id);
    for (const x of [family.master, ...family.children]) {
      if (turnOff) set.add(x);
      else set.delete(x);
    }
  } else if (set.has(id)) {
    set.delete(id);
    set.delete(family.master);
  } else {
    set.add(id);
    if (family.children.every((c) => set.has(c))) set.add(family.master);
  }
  return linkTouchpointTraffic(hidden, set, shown);
}

/**
 * A touchpoint channel's traffic follows it visibly: turning off the black TikTok chip (or the
 * "Touchpoints" master) also turns off the grey TikTok traffic chip, and turning it back on turns
 * that traffic chip back on. Grey chips can still be switched on their own. The "Traffic" master
 * then follows its children (off when every shown traffic chip is off).
 */
function linkTouchpointTraffic(before: FilterId[], set: Set<FilterId>, shown?: FilterId[]): FilterId[] {
  const isShown = (x: FilterId) => !shown || shown.includes(x);
  for (const s of TP_SOURCES) {
    const tp = `tp-${s.id}` as FilterId;
    const tt = `tt-${s.id}` as FilterId;
    const wasOff = before.includes(tp);
    const nowOff = set.has(tp);
    if (!wasOff && nowOff && isShown(tt)) set.add(tt);
    if (wasOff && !nowOff) set.delete(tt);
  }
  const trafficChildren = FILTER_FAMILIES[1].children.filter(isShown);
  if (trafficChildren.length && trafficChildren.every((c) => set.has(c))) set.add('tt');
  else set.delete('tt');
  return [...set];
}

/** Which touchpoint chip controls a touchpoint (null = only the "Touchpoints" chip). */
export function touchpointSource(t: Touchpoint): TpSource | null {
  if (t.platform === 'TikTok') return 'tiktok';
  if (t.platform === 'YouTube') return 'youtube';
  if (t.kind === 'Press') return 'press';
  if (t.kind === 'Event') return 'events';
  return null;
}

/** What the graph and cards should show for the current set of hidden chips. */
export interface GraphView {
  wl: boolean;
  dm: boolean;
  /** "Touchpoints" chip is off: every dark square is hidden. */
  allTpHidden: boolean;
  isTpSourceHidden: (s: TpSource) => boolean;
  /** A traffic source that exists and is filtered out (its grey chip, "Traffic", or its touchpoint channel is off). */
  isTrafficHidden: (c: TrafficSource) => boolean;
  showTouchpoint: (t: Touchpoint) => boolean;
  /** What the hidden chips remove, using the amounts listed in Conversion Points. */
  removed: Removed;
  /** 0–1 share of each series still shown (scales the graph squares). */
  wlShare: number;
  dmShare: number;
  traffic: number;
  /**
   * 0–1 multiplier for the Key Metrics % and gain: each hidden touchpoint channel that has posts in
   * the timeframe takes away 1 / (number of touchpoint channels shown). E.g. YouTube off of 4 → ¾.
   */
  rateScale: number;
  /**
   * Same, for the New Traffic card: the touchpoint cut above, plus 1 / (number of traffic chips
   * shown) for each grey traffic chip turned off on its own (not already off because its
   * touchpoint channel is hidden). E.g. 7 traffic chips → 1/7 each.
   */
  trafficRateScale: number;
}

/** Amounts taken out by the hidden chips for the current timeframe. */
export interface Removed {
  tp: number;
  wl: number;
  dm: number;
  /** Traffic into Steam and into Discord (Steam Traffic / Discord Traffic sections). */
  steamTraffic: number;
  discordTraffic: number;
}

/** Name each chip goes by in the Conversion Points rows ("YouTube → Wishlist", …). */
const CHIP_ROW: Record<TrafficSource, string> = {
  steam: 'Steam',
  discord: 'Discord',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  events: 'Events',
  press: 'Press',
  other: 'Other',
};

/**
 * Share of a Conversion Points section a chip accounts for. A chip with its own row uses that
 * row's share. Chips without a row (and the Other chip) split the section's "Other" share evenly.
 * `chips` is the set of chips that can remove from this section.
 */
function chipShare(rows: [string, number][], chip: TrafficSource, chips: TrafficSource[]): number {
  const row = rows.find(([name]) => name === CHIP_ROW[chip] && name !== 'Other');
  if (row) return row[1];
  const other = rows.find(([name]) => name === 'Other')?.[1] ?? 0;
  const unlisted = chips.filter((c) => c === 'other' || !rows.some(([name]) => name === CHIP_ROW[c]));
  return unlisted.includes(chip) ? other / unlisted.length : 0;
}

/** Steam traffic and the Discord traffic share of it (same figures as the Steam / Discord Traffic sections). */
const DISCORD_TRAFFIC_SHARE = 0.16;

/** Share of the overall traffic the Discord Members chip takes away when it's turned off. */
const MEMBERS_TRAFFIC_CUT = 0.25;

/**
 * Filter rules:
 * - A hidden touchpoint chip (black) removes that channel's listed wishlists, Discord members,
 *   Steam traffic and Discord traffic, plus its posts from New Touchpoints.
 * - A hidden traffic chip (grey) removes only that source's Steam and Discord traffic.
 * Amounts are the numbers shown on the Conversion Points cards for the timeframe.
 * Things that aren't set up yet (see `presence`) are left out entirely: their posts don't show,
 * their traffic isn't counted, and wishlists / members stay off until Steam / Discord is connected.
 */
export function graphView(hidden: FilterId[], state: AppState, days: number, p: Presence = presence(state), end = TODAY): GraphView {
  const off = (id: FilterId) => hidden.includes(id);
  const isTpSourceHidden = (s: TpSource) => off('tp') || off(`tp-${s}`);
  const showTouchpoint = (t: Touchpoint) => {
    if (off('tp')) return false;
    const s = touchpointSource(t);
    if (s && !p.tp.includes(s)) return false; // e.g. TikTok posts before TikTok is connected
    return !s || !off(`tp-${s}`);
  };

  const t = totals(state, days, end);
  const inP = (iso: string) => inPeriod(iso, days, end);
  // No conversion point yet: traffic is the touchpoints' total UTM clicks (split by the Steam
  // traffic shares); with Steam / Discord it's traffic into each, as before.
  const noConv = !p.wishlists && !p.members;
  const steamBase = t.clicks;
  const discordBase = noConv ? 0 : Math.round(t.clicks * DISCORD_TRAFFIC_SHARE);
  const tpChips = TP_SOURCES.map((s) => s.id as TrafficSource);
  const trafficChips = TRAFFIC_SOURCES.map((s) => s.id as TrafficSource);
  const tpOff = tpChips.filter((c) => p.tp.includes(c as TpSource) && isTpSourceHidden(c as TpSource));
  // Hiding a touchpoint channel also hides the traffic it brought in; traffic sources that
  // don't exist yet aren't counted at all.
  const trafficOff = trafficChips.filter((c) => !p.traffic.includes(c) || off('tt') || off(`tt-${c}`) || tpOff.includes(c));
  const src = periodSources(state, days, end);
  const sum = (chips: TrafficSource[], section: string, base: number, from: TrafficSource[]) =>
    chips.reduce((acc, c) => acc + Math.round(base * chipShare(src[section], c, from)), 0);
  // All traffic into Steam / Discord is gone when that conversion point isn't set up or "Traffic" is off.
  const allSteamGone = off('tt') || (!p.wishlists && !noConv) || trafficOff.length === trafficChips.length;
  const allDiscordGone = off('tt') || !p.members || trafficOff.length === trafficChips.length;

  const removed: Removed = {
    tp: state.touchpoints.filter((x) => inP(x.date) && !showTouchpoint(x)).length,
    wl: Math.min(t.wl, sum(tpOff, 'sw', t.wl, tpChips)),
    dm: Math.min(t.dm, sum(tpOff, 'dm', t.dm, tpChips)),
    steamTraffic: allSteamGone ? steamBase : Math.min(steamBase, sum(trafficOff, 'st', steamBase, trafficChips)),
    discordTraffic: allDiscordGone ? discordBase : Math.min(discordBase, sum(trafficOff, 'dt', discordBase, trafficChips)),
  };
  // Hiding Discord Members also takes 1/4 of the overall traffic (into Steam and into Discord alike),
  // on top of what the traffic / touchpoint chips removed, never more than what's left.
  const membersOff = p.members && off('members');
  if (membersOff) {
    removed.steamTraffic = Math.min(steamBase, removed.steamTraffic + Math.round(steamBase * MEMBERS_TRAFFIC_CUT));
    removed.discordTraffic = Math.min(discordBase, removed.discordTraffic + Math.round(discordBase * MEMBERS_TRAFFIC_CUT));
  }
  const left = (total: number, gone: number) => (total > 0 ? Math.max(0, (total - gone) / total) : 1);
  // Hidden touchpoint channels that actually have posts in the timeframe.
  const hiddenWithPosts = p.tp.filter(
    (s) => isTpSourceHidden(s) && state.touchpoints.some((x) => inP(x.date) && touchpointSource(x) === s),
  ).length;

  const tpCut = p.tp.length ? hiddenWithPosts / p.tp.length : 0;
  // Grey traffic chips turned off on their own (their touchpoint channel, if any, is still on).
  const trafficOnlyOff = p.traffic.filter(
    (c) => (off('tt') || off(`tt-${c}`)) && !(p.tp.includes(c as TpSource) && isTpSourceHidden(c as TpSource)),
  ).length;
  const ttCut = p.traffic.length ? trafficOnlyOff / p.traffic.length : 0;

  return {
    rateScale: 1 - tpCut,
    trafficRateScale: Math.max(0, 1 - tpCut - ttCut - (membersOff ? MEMBERS_TRAFFIC_CUT : 0)),
    wl: p.wishlists && !off('wishlists'),
    dm: p.members && !off('members'),
    allTpHidden: off('tp'),
    isTpSourceHidden,
    isTrafficHidden: (c: TrafficSource) => p.traffic.includes(c) && trafficOff.includes(c),
    showTouchpoint,
    removed,
    wlShare: left(t.wl, removed.wl),
    dmShare: left(t.dm, removed.dm),
    traffic: left(steamBase + discordBase, removed.steamTraffic + removed.discordTraffic),
  };
}

/* ---------------- Graph buckets ---------------- */

/** Columns never go above 16 squares (Figma's axis height). */
export const MAX_SQUARES = 16;
/** Traffic is ~50x larger than wishlists, so one traffic square counts 50x the unit. */
export const TRAFFIC_SCALE = 50;

export interface Bucket {
  start: string;
  label: string;
  sub: string;
  /** Date label shown under this column, or null for none. */
  tickLabel: string | null;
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

/** "Jul 31, 2026" for the Insights bar. */
export function rangeLabel(iso: string): string {
  const d = parseDate(iso);
  const m = MONTHS[d.getUTCMonth()];
  return `${m[0]}${m.slice(1).toLowerCase()} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** Hourly view: 6-hour slots, 4 per day (Figma "12AM - 6AM"). */
const HOURS = ['12AM', '6AM', '12PM', '6PM', '12AM'];
const SLOTS_PER_DAY = HOURS.length - 1;
const SLOT_HOURS = 24 / SLOTS_PER_DAY;

/** First day of a timeframe of `days` whole calendar days ending on `end` (7 days = 6 days before + `end`). */
export function periodStart(days: number, end = TODAY): string {
  return addDays(end, -(days - 1));
}

/**
 * Whether a date falls in the timeframe: `days` whole calendar days ending on `end` (presets end
 * today; a custom period ends on its End Date), the same days the graph shows. Periods ending
 * today keep counting scheduled posts dated later, as the presets always have.
 */
export function inPeriod(iso: string, days: number, end = TODAY): boolean {
  return iso >= periodStart(days, end) && (end === TODAY || iso <= end);
}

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
export function totals(state: AppState, days: number, end = TODAY) {
  const live = state.connections.some((c) => c.connected) && state.touchpoints.length > 0;
  const m = days / 7;
  const kpi = (id: string) => (connected(state, id) ? state.kpis.find((k) => k.id === id)?.value ?? 0 : 0);
  return {
    tp: state.touchpoints.filter((t) => inPeriod(t.date, days, end)).length,
    wl: kpiDelta(state, 'steam', days),
    wlTotal: kpi('steam'),
    dm: kpiDelta(state, 'discord', days),
    dmTotal: kpi('discord'),
    impressions: live ? Math.round(funnelOf(state).impressions * m) : 0,
    clicks: live ? Math.round(funnelOf(state).clicks * m) : 0,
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

/** Ranges longer than this are grouped by week so the columns fit the graph width. */
const WEEKLY_AFTER_DAYS = 60;

/** The same day of the month, `months` months before `iso` (clamped to the month's last day, e.g. Feb 28). */
function monthsAgo(iso: string, months: number): string {
  const d = parseDate(iso);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() - months;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return toIso(new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), lastDay))));
}

/** Local calendar date ("2026-12-01") of a Date, matching how TODAY is computed. */
function localIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Most columns the graph shows; past this the squares get too thin at the Figma width. */
const MAX_COLUMNS = 60;
/** Periods up to this many days use 6-hour blocks (4 per day, so at most 56 columns). */
const HOURLY_MAX_DAYS = 14;

/**
 * Columns for a timeframe: the finest column size that keeps the graph at 60 columns or fewer.
 * - Up to 14 days: 6-hour blocks, 4 per day, in whole calendar days (7 days = the 6 days before
 *   today + today = 28 columns). Today's blocks after the current one are empty and "(Pending)".
 * - 15–60 days: 1 column per day, ending on the last day (28 days = 28 columns, 60 days = 60).
 * - Over 60 days: 1 column per week (365 days = 53 columns).
 * `end` is the last day (today for the presets, a custom period's End Date). Each column's
 * `tickLabel` says whether a date label goes under it.
 */
export function buckets(state: AppState, days: number, end = TODAY): Bucket[] {
  // Presets keep their seed (offset 0), so their columns look the same as before.
  const r = rand(days * 7919 + daysBetween(end, TODAY) * 31);
  const t = totals(state, days, end);
  const live = end === TODAY;
  const hourly = days <= HOURLY_MAX_DAYS;
  const weekly = days > WEEKLY_AFTER_DAYS;
  const tpDays = new Set(state.touchpoints.map((p) => p.date));
  // `end` is exclusive: a slot covers start ≤ date < end. `h` is the 6-hour block (hourly only).
  const slots: { start: string; end: string; sub: string; w: number; h: number; tickLabel: string | null }[] = [];

  if (hourly) {
    // Whole calendar days, 4 blocks each, ending with the last day's 6PM–12AM block (7 days =
    // the 6 days before today + today = 28 columns; a past custom period covers Start–End in full).
    // Ending today, the blocks later than the current one haven't happened yet: they stay empty
    // and the scrubber marks them "(Pending)".
    const nowSlot = Math.floor(new Date().getHours() / SLOT_HOURS);
    const total = days * SLOTS_PER_DAY;
    // A label on the start (12AM block) of every day, or every other day past 8 days, so there
    // are never more than 8; counted back from the last day so it's always labelled.
    const dayStep = Math.ceil(days / 8);
    for (let k = total - 1; k >= 0; k--) {
      const idx = SLOTS_PER_DAY - 1 - k;
      const h = ((idx % SLOTS_PER_DAY) + SLOTS_PER_DAY) % SLOTS_PER_DAY;
      const iso = addDays(end, Math.floor(idx / SLOTS_PER_DAY));
      const pending = live && iso === TODAY && h > nowSlot;
      const boost = tpDays.has(iso) ? 1.7 : 1;
      const wave = 0.45 + 0.55 * Math.sin(((h + 0.5) / SLOTS_PER_DAY) * Math.PI);
      const labelled = h === 0 && daysBetween(iso, end) % dayStep === 0;
      slots.push({
        start: iso,
        end: addDays(iso, 1),
        sub: `${HOURS[h]} - ${HOURS[h + 1]}${pending ? ' (Pending)' : ''}`,
        // Pending blocks get no share of the period's numbers.
        w: pending ? 0 : wave * boost * (0.6 + r() * 0.8),
        h,
        tickLabel: labelled ? dateLabel(iso, false) : null,
      });
    }
  } else if (weekly) {
    const start = periodStart(days, end);
    for (let d = 0; d < days; d += 7) {
      const iso = addDays(start, d);
      const weekEnd = addDays(iso, 7);
      const boost = state.touchpoints.some((p) => p.date >= iso && p.date < weekEnd) ? 1.4 : 1;
      // Labels are added below (one per month).
      slots.push({ start: iso, end: weekEnd, sub: `Week of ${dateLabel(iso, false)} – ${dateLabel(addDays(iso, 6), false)}`, w: boost * (0.6 + r() * 0.8), h: -1, tickLabel: null });
    }
    // One label per month on the last day's day of the month ("DEC 1" over "2025" … "DEC 1" over
    // "2026"), each under the week that contains it; the last day lands on the last column.
    // The "\n" puts the year on a second line (Graph.tsx splits it).
    const twoLine = (iso: string) => `${dateLabel(iso, false)}\n${parseDate(iso).getUTCFullYear()}`;
    for (let m = 12; m >= 0; m--) {
      const date = monthsAgo(end, m);
      if (date < start) continue;
      const col = Math.min(slots.length - 1, Math.floor(daysBetween(start, date) / 7));
      slots[col].tickLabel = twoLine(date);
    }
    slots[slots.length - 1].tickLabel = twoLine(end);
  } else {
    // One column per day through the last day, at most 60 (28 days = 28 columns, 60 days = 60).
    const n = Math.min(days, MAX_COLUMNS);
    const start = addDays(end, -(n - 1));
    const every = labelEvery(n);
    for (let i = 0; i < n; i++) {
      const iso = addDays(start, i);
      const boost = tpDays.has(iso) ? 1.7 : 1;
      slots.push({ start: iso, end: addDays(iso, 1), sub: 'All day', w: boost * (0.6 + r() * 0.8), h: -1, tickLabel: i % every === 0 ? dateLabel(iso, false) : null });
    }
    // The last day's date under the last column too, when it's far enough from the label before
    // it not to overlap (60 days: 4 columns after the last label).
    if ((n - 1) % every >= every - 1) slots[n - 1].tickLabel = dateLabel(end, false);
  }

  // Hourly view: which day + 6-hour block each touchpoint belongs to.
  const now = new Date();
  const nowSlot = Math.floor(now.getHours() / SLOT_HOURS);
  const tpBlock = (p: Touchpoint): { date: string; h: number } => {
    if (p.hoursAgo !== undefined) {
      // Real clock: now − hoursAgo, so it can never land in a future block.
      const at = new Date(now.getTime() - p.hoursAgo * 3_600_000);
      return { date: localIso(at), h: Math.floor(at.getHours() / SLOT_HOURS) };
    }
    // No time given: 1PM on its date, but never later than the current block today.
    const h = Math.floor(13 / SLOT_HOURS);
    return { date: p.date, h: p.date === TODAY ? Math.min(h, nowSlot) : h };
  };

  const w = slots.map((s) => s.w);
  const wl = distribute(t.wl, w);
  const dm = distribute(t.dm, w.map((x, i) => x * (0.5 + ((i * 7) % 5) / 5)));
  const tt = distribute(t.clicks, w.map((x, i) => x * (0.7 + ((i * 3) % 4) / 6)));
  return slots.map((s, i) => {
    const tps = state.touchpoints.filter((p) => {
      if (!hourly) return p.date >= s.start && p.date < s.end;
      const b = tpBlock(p);
      return b.date === s.start && b.h === s.h;
    });
    return { start: s.start, label: dateLabel(s.start), sub: s.sub, tickLabel: s.tickLabel, tp: tps.length, tps, wl: wl[i], dm: dm[i], tt: tt[i] };
  });
}

/** Value of one square for wishlists / members (traffic squares count TRAFFIC_SCALE times this). */
export function squareUnit(data: Bucket[]): number {
  // Wishlists and members overlap on the graph, so a column is as tall as the larger of the two.
  const peak = Math.max(1, ...data.map((b) => Math.max(b.wl, b.dm) + b.tt / TRAFFIC_SCALE + (b.tp ? 1 : 0)));
  const raw = peak / (MAX_SQUARES - 1);
  const nice = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 250, 500, 1000];
  return nice.find((n) => n >= raw) ?? Math.ceil(raw);
}

/**
 * Daily view: a date label every this many columns, for about 5–12 labels
 * (15–20 columns: every 3; up to 30, e.g. 28 days: every 7; up to 60: every 5).
 * The 6-hour view labels each day's start and the weekly view labels by month.
 */
export function labelEvery(columns: number): number {
  return columns <= 20 ? 3 : columns <= 30 ? 7 : 5;
}

/* ---------------- Metric cards ---------------- */

export interface MetricCardData {
  label: string;
  color: string;
  value: string;
  /** Top-right figure: growth ("+89.1%", green when `positive`) or a source share ("20.0%", grey). */
  rate: string;
  positive?: boolean;
  /** Footer: "+2,412 last 7d". */
  change: string;
  lu: string;
  series?: keyof typeof SERIES;
  /** Colours the % pill by sign (green / red / grey). Cards without it: green pill when `positive`, else grey text. */
  tone?: 'positive' | 'negative' | 'neutral';
  /** Show `tone` as coloured text only, without the pill background. */
  textOnly?: boolean;
  /**
   * What the card's number depends on, for greying it out when the filters hide it (see
   * `cardFiltered`): a whole series, a touchpoint channel (black chip) and / or a traffic source.
   */
  deps?: { series?: 'wishlists' | 'members' | 'traffic'; tp?: TpSource; tt?: TrafficSource };
}

/**
 * Whether the filters hide what a card counts (it then gets the grey "(Filtered)" look):
 * its series is off, its touchpoint channel is off, or its traffic source is off (a hidden
 * channel hides its traffic too). Matches what the filters take out of the graph and Key Metrics.
 */
export function cardFiltered(card: MetricCardData, view: GraphView): boolean {
  const d = card.deps;
  if (!d) return false;
  if (d.series === 'wishlists' && !view.wl) return true;
  if (d.series === 'members' && !view.dm) return true;
  if (d.series === 'traffic' && view.traffic === 0) return true;
  if (d.tp && view.isTpSourceHidden(d.tp)) return true;
  return !!d.tt && view.isTrafficHidden(d.tt);
}

/** Pill colour for a % string: "−12.5%" → negative, "+0%" / "0.00%" → neutral, else positive. */
function toneOf(rate: string): NonNullable<MetricCardData['tone']> {
  if (/^[−-]/.test(rate)) return 'negative';
  return parseFloat(rate.replace(/[^\d.]/g, '')) ? 'positive' : 'neutral';
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const period = (days: number) => `last ${days}d`;
/** Source shares keep one decimal ("20.0%"). */
const pct = (r: number) => `${(r * 100).toFixed(1)}%`;
/** Growth rates drop a trailing ".0" ("+100%", "+89.1%"), as in Figma. */
const growthPct = (r: number) => `${Number((r * 100).toFixed(1))}%`;

/**
 * A growth card (made-up rate, real value): the footer is how much was gained over the
 * previous period of the same length, i.e. value − value / (1 + rate).
 *
 * Key Metrics with touchpoint filters on: `scale` (0–1) shrinks the rate and the gain, and the gain
 * is taken from the `unfiltered` value. E.g. hiding 1 of 4 channels → ¾ of the % and ¾ of the gain.
 */
function growthCard(
  label: string,
  color: string,
  value: number,
  rate: number,
  days: number,
  lu: string,
  series?: MetricCardData['series'],
  unfiltered?: number,
  scale = 1,
): MetricCardData {
  const base = unfiltered ?? value;
  const gain = (base - base / (1 + rate)) * scale;
  return {
    label,
    color,
    value: fmt(value),
    rate: `+${growthPct(rate * scale)}`,
    positive: value > 0 && rate * scale > 0,
    change: `+${fmt(gain)} ${period(days)}`,
    lu,
    series,
  };
}

/** Key Metrics slots in the row; empty slots show a "+" placeholder card. */
export const KEY_METRIC_SLOTS = 4;

/**
 * Key Metrics row: every connected conversion point (Steam wishlists, Discord members) shows by
 * default, then New Touchpoints and New Traffic once a touchpoint channel exists (see `presence`).
 * Goals only set the order: a conversion point with an open goal of its type comes first.
 * `removed` (from the filters) is subtracted, so hiding e.g. YouTube takes out the YouTube amounts
 * listed in Conversion Points. New Traffic is total traffic: into Steam plus into Discord (or the
 * total UTM clicks before either is connected).
 */
export function keyMetrics(
  state: AppState,
  days: number,
  removed?: Removed,
  p: Presence = presence(state),
  /** From graphView: hidden touchpoint channels take their share off every card's % and gain. */
  rateScale = 1,
  /** From graphView: New Traffic's scale (touchpoint cut + grey traffic chips turned off). */
  trafficRateScale = rateScale,
  /** Last day of the timeframe (a custom period's End Date; today for the presets). */
  end = TODAY,
): MetricCardData[] {
  const t = totals(state, days, end);
  const r = removed ?? { tp: 0, wl: 0, dm: 0, steamTraffic: 0, discordTraffic: 0 };
  // Discord's share only exists once a conversion point is connected (matches graphView's bases).
  const traffic = t.clicks + (p.wishlists || p.members ? Math.round(t.clicks * DISCORD_TRAFFIC_SHARE) : 0);
  // Values with no filters on (things not set up yet are still left out), for the % comparison.
  const base = graphView([], state, days, p, end).removed;
  const fullTraffic = Math.max(0, traffic - base.steamTraffic - base.discordTraffic);
  const fullTp = Math.max(0, t.tp - base.tp);
  const lu = (id: string) => state.kpis.find((k) => k.id === id)?.updated ?? '1h';
  // Conversion points with an open goal of their type move to the front.
  const hasGoal = (type: GoalType) => state.goals.some((g) => g.type === type && !g.completedAt);
  // Last two arguments: the unfiltered value (the gain is based on it) and the filter scale
  // (hiding 1 of 4 channels leaves ¾ of the % and ¾ of the gain).
  const conversion = [
    ...(p.wishlists
      ? [{ goal: hasGoal('Steam wishlists'), card: growthCard('New Wishlists', SERIES.wishlists, Math.max(0, t.wl - r.wl), 0.891, days, lu('steam'), 'wishlists', t.wl, rateScale) }]
      : []),
    ...(p.members
      ? [{ goal: hasGoal('Discord members'), card: growthCard('New Members', SERIES.members, Math.max(0, t.dm - r.dm), 2.76, days, lu('discord'), 'members', t.dm, rateScale) }]
      : []),
  ];
  return [
    ...conversion.filter((c) => c.goal).map((c) => c.card),
    ...conversion.filter((c) => !c.goal).map((c) => c.card),
    ...(p.anyTp
      ? [
          growthCard('New Touchpoints', SERIES.touchpoints, Math.max(0, t.tp - r.tp), 1, days, '4h', 'touchpoints', fullTp, rateScale),
          growthCard('New Traffic', TRAFFIC_SWATCH, Math.max(0, traffic - r.steamTraffic - r.discordTraffic), 0.576, days, '1h', 'traffic', fullTraffic, trafficRateScale),
        ]
      : []),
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

/** Rows whose share follows the channel's posting (the touchpoint channels). */
const TP_ROWS = ['TikTok', 'YouTube', 'Events', 'Press'];

/**
 * SOURCES adjusted for the timeframe, so channel shares (and so rankings) shift between periods:
 * each touchpoint channel's share is boosted by how many posts it has in the timeframe (up to +60%
 * for the busiest channel), every row gets a small fixed nudge per timeframe length (±15%), and the
 * rows are re-balanced so they still sum to 100% ("Other" keeps its share). Same timeframe → same result.
 * Conversion Points, the filters and Performance Rankings all read these, so their numbers agree.
 */
export function periodSources(state: AppState, days: number, end = TODAY): Record<string, [string, number][]> {
  const posts: Record<string, number> = {};
  for (const x of state.touchpoints) {
    const s = touchpointSource(x);
    if (s && inPeriod(x.date, days, end)) posts[CHIP_ROW[s]] = (posts[CHIP_ROW[s]] ?? 0) + 1;
  }
  const most = Math.max(1, ...Object.values(posts));
  const out: Record<string, [string, number][]> = {};
  Object.entries(SOURCES).forEach(([id, rows], si) => {
    const next = rand(days * 97 + si * 13);
    const other = rows.find(([n]) => n === 'Other')?.[1] ?? 0;
    const weights = rows.map(([name, share]) => {
      if (name === 'Other') return 0;
      const nudge = 0.85 + next() * 0.3;
      const boost = TP_ROWS.includes(name) ? 1 + (0.6 * (posts[name] ?? 0)) / most : 1;
      return share * nudge * boost;
    });
    const sum = weights.reduce((a, b) => a + b, 0) || 1;
    out[id] = rows.map(([name], i) => [name, name === 'Other' ? other : (weights[i] / sum) * (1 - other)]);
  });
  return out;
}

/** Chip id for each Conversion Points row name ("YouTube" → youtube). */
const ROW_CHIP: Record<string, TrafficSource> = Object.fromEntries(
  (Object.entries(CHIP_ROW) as [TrafficSource, string][]).map(([chip, name]) => [name, chip]),
);

/**
 * Conversion Points sections (Figma SW / ST / DM / DT), from the same live numbers.
 * Only sections that are set up appear (Steam pair when Steam is connected; Discord pair when
 * Discord is connected), and only rows for channels that exist yet ("Other" always).
 */
export function sections(state: AppState, days: number, p: Presence = presence(state), end = TODAY): Section[] {
  const t = totals(state, days, end);
  const src = periodSources(state, days, end);
  // Wishlist / member rows: touchpoint channels that exist, Steam / Discord when connected.
  const convRow = (name: string) =>
    name === 'Other' || (name === 'Steam' ? p.steam : name === 'Discord' ? p.discord : p.tp.includes(ROW_CHIP[name] as TpSource));
  // Traffic rows: traffic sources that exist yet.
  const trafficRow = (name: string) => p.traffic.includes(ROW_CHIP[name]);
  const rowShown = (id: string) => (id === 'st' || id === 'dt' ? trafficRow : convRow);
  const mk = (
    id: string,
    title: string,
    color: string,
    series: Section['series'],
    total: [string, number],
    fresh: [string, number],
    perDay: string,
    arrow: string,
  ): Section => {
    const freshCard = growthCard(fresh[0], color, fresh[1], 0.94, days, '4h');
    const freshGain = fresh[1] - fresh[1] / 1.94;
    const isTraffic = id === 'st' || id === 'dt';
    return {
      id,
      title,
      color,
      series,
      total: `+${fmt(fresh[1])}`,
      cards: [
        growthCard(total[0], color, total[1], 0.695, days, '10m'),
        freshCard,
        growthCard(perDay, color, fresh[1] / days, 0.362, days, '1h'),
        ...src[id].filter(([name]) => rowShown(id)(name)).map(([name, share]) => ({
          label: `${name} → ${arrow}`,
          color,
          value: fmt(fresh[1] * share),
          rate: pct(share),
          change: `+${fmt(freshGain * share)} ${period(days)}`,
          lu: '30m',
          // Greyed when the filters hide this row: traffic rows by their traffic source, wishlist /
          // member rows by their touchpoint channel (Steam / Discord / Other rows have no chip there).
          deps: isTraffic
            ? { series: 'traffic' as const, tt: ROW_CHIP[name] }
            : {
                series: series as 'wishlists' | 'members',
                tp: (TP_SOURCES.some((s) => s.id === ROW_CHIP[name]) ? ROW_CHIP[name] : undefined) as TpSource | undefined,
              },
        })),
      ],
    };
  };
  // Each traffic section sits above the conversion point it feeds (traffic → wishlists / members).
  return [
    ...(p.wishlists
      ? [
          mk('st', 'Steam Traffic', TRAFFIC_SWATCH, 'traffic', ['Total Traffic', t.impressions], ['New Traffic → Steam', t.clicks], 'Avg. Traffic/day', 'Steam'),
          mk('sw', 'Steam Wishlists', SERIES.wishlists, 'wishlists', ['Total Wishlists', t.wlTotal], ['New Wishlists', t.wl], 'Avg. Wishlists/day', 'Wishlist'),
        ]
      : []),
    ...(p.members
      ? [
          mk('dt', 'Discord Traffic', TRAFFIC_SWATCH, 'traffic', ['Total Traffic', t.impressions], ['New Traffic → Discord', Math.round(t.clicks * DISCORD_TRAFFIC_SHARE)], 'Avg. Traffic/day', 'Discord'),
          mk('dm', 'Discord Members', SERIES.members, 'members', ['Total Discord Members', t.dmTotal], ['New Discord Members', t.dm], 'Avg. Members/day', 'Member'),
        ]
      : []),
  ];
}

/** A card built from ready values; the rate can be negative ("−12.5%", no green pill). */
function plainCard(label: string, color: string, value: string, rate: number, change: string, lu: string): MetricCardData {
  return { label, color, value, rate: `${rate < 0 ? '−' : '+'}${growthPct(Math.abs(rate))}`, positive: rate > 0, change, lu };
}

/** Conversion rates keep two decimals ("2.50%"). */
const pct2 = (r: number) => `${(r * 100).toFixed(2)}%`;

/**
 * Views / followers gained in the timeframe from a KPI's total and weekly gain (the Home figures).
 * The weekly growth compounds backwards, so long timeframes approach the total instead of passing it
 * (7 days = the weekly gain exactly).
 */
function kpiGain(total: number, weekly: number, days: number): number {
  if (total <= 0) return 0;
  const keep = Math.max(0, 1 - weekly / total);
  return Math.round(total * (1 - keep ** (days / 7)));
}

/** Social channels: which KPIs hold their views and followers, and what the follow is called. */
const SOCIAL: Partial<Record<TpSource, { views: string; follows: string; noun: string; verb: string; cvrRate: number }>> = {
  tiktok: { views: 'tiktok-views', follows: 'tiktok', noun: 'Followers', verb: 'Follow', cvrRate: 0.084 },
  youtube: { views: 'youtube-views', follows: 'youtube', noun: 'Subscribers', verb: 'Sub', cvrRate: 0.061 },
};

/**
 * Touchpoint Channels sections (Figma): only channels that exist yet (see `presence`).
 * - TikTok / YouTube: posts (real touchpoints), views and followers / subscribers (the Home KPIs),
 *   and view → follow rates worked out from those.
 * - Events / Press: posts of that kind, and the UTM traffic they sent (same amounts as Conversion
 *   Points; the all-time total is the weekly funnel × weeks since the campaign started).
 * "Total" cards' % is the real growth over the timeframe (new ÷ what there was before). "New Posts"
 * compares with the previous period of the same length. Other rates are made-up trends.
 */
export function touchpointSections(state: AppState, days: number, p: Presence = presence(state), end = TODAY): Section[] {
  const t = totals(state, days, end);
  const src = periodSources(state, days, end);
  // This timeframe's first day, and the same number of days before it ("New Posts vs prev.").
  const since = periodStart(days, end);
  const before = addDays(since, -days);
  const trafficChips = TRAFFIC_SOURCES.map((s) => s.id as TrafficSource);
  const c = SERIES.touchpoints;
  const kpi = (id: string) => {
    const k = state.kpis.find((x) => x.id === id);
    return k && connected(state, k.source) ? k : undefined;
  };
  // Growth over the timeframe for a total that gained `fresh` in it.
  const totalRate = (total: number, fresh: number) => (total - fresh > 0 ? fresh / (total - fresh) : fresh > 0 ? 1 : 0);
  const totalCard = (label: string, total: number, fresh: number, lu: string) =>
    plainCard(label, c, fmt(total), totalRate(total, fresh), `+${fmt(fresh)} ${period(days)}`, lu);
  // All traffic since the campaign started (weekly funnel × weeks), at least the timeframe's traffic.
  const weeks = state.project ? Math.max(1, daysBetween(state.project.campaignStart, end) / 7) : 1;
  const allClicks = t.clicks ? Math.round((t.clicks / (days / 7)) * weeks) : 0;

  return TP_SOURCES.filter((s) => p.tp.includes(s.id)).map((s) => {
    // Everything posted up to the end of the timeframe (a past custom period ignores later posts).
    const all = state.touchpoints.filter((x) => touchpointSource(x) === s.id && (end === TODAY || x.date <= end));
    const fresh = all.filter((x) => inPeriod(x.date, days, end)).length;
    const prev = all.filter((x) => x.date >= before && x.date < since).length;
    const postRate = prev ? (fresh - prev) / prev : fresh ? 1 : 0;
    const posts = (noun: string) => [
      totalCard(`Total ${noun}`, all.length, fresh, '10m'),
      plainCard(`New ${noun}`, c, fmt(fresh), postRate, `${fresh - prev >= 0 ? '+' : '−'}${fmt(Math.abs(fresh - prev))} vs prev. ${days}d`, '10m'),
    ];

    const social = SOCIAL[s.id];
    let cards: MetricCardData[];
    if (social) {
      const v = kpi(social.views);
      const f = kpi(social.follows);
      const views = v?.value ?? 0;
      const follows = f?.value ?? 0;
      const newViews = kpiGain(views, v?.delta7 ?? 0, days);
      const newFollows = kpiGain(follows, f?.delta7 ?? 0, days);
      // Lifetime follows per view, and the same before this timeframe (for the change).
      const avg = views ? follows / views : 0;
      const avgBefore = views - newViews > 0 ? (follows - newFollows) / (views - newViews) : avg;
      const cvr = newViews ? newFollows / newViews : 0;
      const cvrGain = cvr - cvr / (1 + social.cvrRate);
      cards = [
        ...posts('Posts'),
        totalCard('Total Views (Internal)', views, newViews, v?.updated ?? '1h'),
        growthCard('New Views (Internal)', c, newViews, 0.18, days, v?.updated ?? '1h'),
        totalCard(`Total ${social.noun}`, follows, newFollows, f?.updated ?? '1h'),
        growthCard(`New ${social.noun}`, c, newFollows, 0.22, days, f?.updated ?? '1h'),
        plainCard(`Total Avg. View → ${social.verb}`, c, pct2(avg), avgBefore ? avg / avgBefore - 1 : 0, `${avg - avgBefore >= 0 ? '+' : '−'}${pct2(Math.abs(avg - avgBefore))} ${period(days)}`, '10m'),
        plainCard(`View → ${social.verb} CVR`, c, pct2(cvr), cvr ? social.cvrRate : 0, `+${pct2(cvrGain)} ${period(days)}`, '30m'),
      ];
    } else {
      // UTM traffic this channel sent into the conversion points that are set up.
      const share = (base: number, section: string) => Math.round(base * chipShare(src[section], s.id, trafficChips));
      const utm = (clicks: number) =>
        // Before Steam / Discord are connected, all of its UTM clicks count (split by the Steam shares).
        (p.wishlists || (!p.wishlists && !p.members) ? share(clicks, 'st') : 0) +
        (p.members ? share(Math.round(clicks * DISCORD_TRAFFIC_SHARE), 'dt') : 0);
      const newUtm = utm(t.clicks);
      const totalUtm = Math.max(newUtm, utm(allClicks));
      cards = [
        ...posts(s.id === 'events' ? 'Events Attended' : 'Press Releases'),
        totalCard('Total UTM Traffic', totalUtm, newUtm, '1h'),
        growthCard('New UTM Traffic', c, newUtm, 0.31, days, '4h'),
      ];
    }
    // Every % is a pill coloured by its sign.
    // Greyed when this channel is filtered out; the UTM traffic cards also when its traffic chip is off.
    cards = cards.map((card) => ({
      ...card,
      tone: toneOf(card.rate),
      deps: { tp: s.id, tt: card.label.includes('UTM') ? s.id : undefined },
    }));
    return { id: s.id, title: s.label, total: `+${fresh}`, color: c, series: 'touchpoints' as const, cards };
  });
}

/** Performance Rankings: the conversion points each channel is ranked on (Figma order). */
const RANKED: { section: string; arrow: string; color: string; needs: 'wishlists' | 'members' }[] = [
  { section: 'st', arrow: 'Steam', color: TRAFFIC_SWATCH, needs: 'wishlists' },
  { section: 'sw', arrow: 'Wishlist', color: SERIES.wishlists, needs: 'wishlists' },
  { section: 'dt', arrow: 'Discord', color: TRAFFIC_SWATCH, needs: 'members' },
  { section: 'dm', arrow: 'Member', color: SERIES.members, needs: 'members' },
];

/**
 * Performance Rankings sections: "Best Touchpoints" and "Worst Touchpoints" (the macro view; each
 * channel's detail lives in Conversion Points and Touchpoint Channels). Per conversion point, the
 * top row is the channel ranked first / last ("#1 · Out of 4 TP(s)") and the bottom row is the
 * amount it brought in. Shares come from `periodSources`, so the ranking changes with the timeframe
 * and every amount matches the Conversion Points row of the same name. Steam cards need Steam
 * Wishlists set up, Discord cards Discord Members.
 */
export function rankingSections(state: AppState, days: number, p: Presence = presence(state), end = TODAY): Section[] {
  const t = totals(state, days, end);
  const src = periodSources(state, days, end);
  const metrics = RANKED.filter((m) => p[m.needs]);
  if (!metrics.length || !p.tp.length) return [];
  const base: Record<string, number> = { st: t.clicks, sw: t.wl, dt: Math.round(t.clicks * DISCORD_TRAFFIC_SHARE), dm: t.dm };
  const shown = p.tp.map((id) => CHIP_ROW[id]);
  const n = shown.length;
  const outOf = `Out of ${n} TP(s)`;
  const lu = (m: (typeof RANKED)[number]) => (m.needs === 'wishlists' ? '4h' : '30m');
  // Each conversion point's channels, best first.
  const ranked = metrics.map((m) => ({ m, list: src[m.section].filter(([row]) => shown.includes(row)).sort((a, b) => b[1] - a[1]) }));
  /**
   * What a ranked card depends on: the channel (black chip), the conversion point's series, and for
   * the → Steam / → Discord traffic cards the channel's traffic source.
   */
  const depsOf = (m: (typeof RANKED)[number], name: string): MetricCardData['deps'] => {
    const isTraffic = m.section === 'st' || m.section === 'dt';
    const chip = ROW_CHIP[name];
    return {
      series: isTraffic ? 'traffic' : m.section === 'sw' ? 'wishlists' : 'members',
      tp: chip as TpSource,
      tt: isTraffic ? chip : undefined,
    };
  };
  const amountCard = (m: (typeof RANKED)[number], name: string, share: number): MetricCardData => {
    const amount = base[m.section];
    return {
      label: `${name} → ${m.arrow}`,
      color: m.color,
      value: fmt(amount * share),
      rate: pct(share),
      change: `+${fmt((amount - amount / 1.94) * share)} ${period(days)}`,
      lu: lu(m),
      deps: depsOf(m, name),
    };
  };
  /**
   * Rank card: colour shows the rank, nothing else — green pill for #1, red for last (2+ channels),
   * grey in between. The %s are shares, never negative, so the amount cards below stay grey text
   * (green / red elsewhere on the page means up / down).
   */
  const rankCard = (m: (typeof RANKED)[number], name: string, share: number, rank: number): MetricCardData => ({
    label: `${name} → ${m.arrow}`,
    color: m.color,
    value: `#${rank}`,
    rate: pct(share),
    tone: rank === 1 ? 'positive' : n > 1 && rank === n ? 'negative' : 'neutral',
    change: outOf,
    lu: lu(m),
    deps: depsOf(m, name),
  });

  /**
   * "Best Touchpoints" / "Worst Touchpoints": per conversion point, the channel ranked first / last
   * (top row: its rank, bottom row: its amount). Worst only shows when there's more than one channel.
   */
  const pick = (id: string, title: string, color: string, at: (len: number) => number): Section => ({
    id,
    title,
    total: '',
    color,
    series: 'touchpoints' as const,
    cards: [
      ...ranked.map(({ m, list }) => {
        const i = at(list.length);
        return rankCard(m, list[i][0], list[i][1], i + 1);
      }),
      ...ranked.map(({ m, list }) => {
        const i = at(list.length);
        return amountCard(m, list[i][0], list[i][1]);
      }),
    ],
  });
  return [
    pick('best', 'Best Touchpoints', 'var(--positive)', () => 0),
    ...(n > 1 ? [pick('worst', 'Worst Touchpoints', 'var(--negative)', (len) => len - 1)] : []),
  ];
}

/** Icons for touchpoint rows (overview list, graph hover card). */
export const TP_THUMB = { press: 'tp-press', storefront: 'tp-storefront', community: 'tp-community', megaphone: 'tp-megaphone', video: 'type-shorts' } as const;
