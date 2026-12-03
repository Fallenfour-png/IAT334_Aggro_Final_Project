import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dayOfMonth, daysFromToday, formatAgo, formatNumber, monthTag, parseDate } from '../../lib/dates';
import { Icon } from '../../lib/icons';
import { DUE_DAYS, goalCurrent, goalDaysLeft, goalMeta, goalPercent, goalSortDate, goalStatus, RANGE_DAYS, funnelFor } from '../../state/selectors';
import { useStore } from '../../state/store';
import {
  DUE_WINDOWS,
  GOAL_CATEGORY,
  RANGES,
  type AppState,
  type DueWindow,
  type Goal,
  type GoalCategory,
  type GoalStatus,
  type Range,
  type Touchpoint,
} from '../../state/types';
import { FilterButton, FilterChips, MenuOption, Popover } from '../../components/ui/Menu';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { inRange } from './HeaderSection';
import { SEP } from '../../lib/meta';
import { orgName } from '../Plan/planData';

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="btn btn--primary t-btn" onClick={onClick}>
      {'Add + '}
    </button>
  );
}

/**
 * Text link with the accent arrow ("View analytics →", "View connections →", "View all →").
 * `nav`: it opens another page, so the text is underlined like a hyperlink.
 */
export function LinkButton({ label, onClick, nav }: { label: string; onClick: () => void; nav?: boolean }) {
  return (
    <button type="button" className={`btn btn--link t-btn${nav ? ' link-nav' : ''}`} onClick={onClick}>
      {label}
      <Icon name="arrow-right-18" size={18} tint />
    </button>
  );
}

function EmptyState({ icon, title, lines, action }: { icon: string; title: string; lines: [string, string]; action: React.ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon">
        <Icon name={icon} size={24} />
      </div>
      <p className="t-h4 c-1">{title}</p>
      <p className="t-body-2 c-2">
        {lines[0]}
        <br />
        {lines[1]}
      </p>
      {action}
    </div>
  );
}

/** Figma "Empty" filter state: nothing matches the active filters. */
export function NoMatch({ title, lines, onClear }: { title: string; lines: [string, string]; onClear: () => void }) {
  return (
    <EmptyState icon="search-16" title={title} lines={lines} action={<LinkButton label="Clear filter" onClick={onClear} />} />
  );
}

/** Card date filter: outline button (calendar + period + chevron), one period per card. */
export function DateFilter<T extends string>({ value, options, onChange }: { value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <Popover
      menuClassName="menu menu--list filter-menu"
      menuStyle={{ width: 220 }}
      trigger={({ open, toggle }) => (
        <button type="button" className="btn btn--outline date-filter" aria-expanded={open} onClick={toggle}>
          <Icon name="calendar-16" size={16} tint />
          <span className="t-btn">{value}</span>
          <Icon name="filter-chevron" size={18} tint />
        </button>
      )}
    >
      {(close) =>
        options.map((o) => (
          <MenuOption
            key={o}
            label={o}
            selected={value === o}
            onSelect={() => {
              onChange(o);
              close();
            }}
          />
        ))
      }
    </Popover>
  );
}

/** At 1650px and below the card date filter folds into the card's Filter menu as a DATE column. */
export function useCompactFilters() {
  return useMediaQuery('(max-width: 1650px)');
}

export function DateColumn<T extends string>({ value, options, onChange }: { value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <div className="menu-column">
      <p className="t-banner menu-heading">DATE</p>
      {options.map((o) => (
        <MenuOption key={o} label={o} selected={value === o} onSelect={() => onChange(o)} />
      ))}
    </div>
  );
}

/* ---------------- Goals ---------------- */

const STATUS_OPTIONS: ('All goals' | GoalStatus)[] = ['All goals', 'On track', 'Behind', 'Completed', 'Not started'];
const CATEGORY_OPTIONS: ('All types' | GoalCategory)[] = ['All types', 'Wishlists', 'Community', 'Press', 'Content', 'Revenue'];
const SORTS = ['Due date', 'Progress', 'Name'] as const;
type GoalSort = (typeof SORTS)[number];

function statusClass(s: GoalStatus) {
  return `status--${s.toLowerCase().replace(' ', '-')}`;
}

export function GoalRow({ goal, onOpen }: { goal: Goal; onOpen: () => void }) {
  const { state } = useStore();
  const status = goalStatus(state, goal);
  const pct = goalPercent(goalCurrent(state, goal), goal.target);
  const fill = status === 'Behind' ? 'bar__fill--behind' : status === 'Completed' ? 'bar__fill--completed' : '';
  return (
    <button type="button" className="goal-row" onClick={onOpen}>
      <div className="goal-row__body">
        <div className="goal-row__top">
          <p className="t-body c-1">{goal.title}</p>
          <span className={`status t-sub2 ${statusClass(status)}`}>{status}</span>
          <p className="t-body c-1 nowrap">{pct}%</p>
        </div>
        <div className="bar">
          <div className={`bar__fill ${fill}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="t-body-2 c-2 pre">{goalMeta(state, goal)}</p>
      </div>
      <span className="icon-btn" aria-hidden>
        <Icon name="edit-sm" size={16} tint />
      </span>
    </button>
  );
}

/** `variant="plan"`: Planner v5 Goals card, every goal in a scrolling list (same filters as Home, no View all). */
export function GoalsCard({ onAdd, onOpen, variant = 'home' }: { onAdd: () => void; onOpen: (g: Goal) => void; variant?: 'home' | 'plan' }) {
  const plan = variant === 'plan';
  const { state } = useStore();
  const navigate = useNavigate();
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]>('All goals');
  const [category, setCategory] = useState<(typeof CATEGORY_OPTIONS)[number]>('All types');
  const [sort, setSort] = useState<GoalSort>('Due date');
  const [due, setDue] = useState<DueWindow>(state.due);
  const compact = useCompactFilters();
  const dateOn = compact && due !== state.due;
  const filtered = status !== 'All goals' || category !== 'All types';
  const goalFilterCount = (status !== 'All goals' ? 1 : 0) + (category !== 'All types' ? 1 : 0) + (dateOn ? 1 : 0);
  const clearGoalFilters = () => {
    setStatus('All goals');
    setCategory('All types');
    if (compact) setDue(state.due);
  };

  const windowDays = DUE_DAYS[due];
  const goals = state.goals
    .filter((g) => goalStatus(state, g) === 'Completed' || goalDaysLeft(g) <= windowDays || !g.due)
    .filter((g) => status === 'All goals' || goalStatus(state, g) === status)
    .filter((g) => category === 'All types' || GOAL_CATEGORY[g.type] === category)
    .sort((a, b) => {
      if (sort === 'Name') return a.title.localeCompare(b.title);
      if (sort === 'Progress') return goalPercent(goalCurrent(state, b), b.target) - goalPercent(goalCurrent(state, a), a.target);
      return goalSortDate(state, a).localeCompare(goalSortDate(state, b));
    });
  // Figma v5: Home shows the first 3 ("Showing 3 of 9" + View all); Plan lists every goal.
  const shown = plan ? goals : goals.slice(0, 3);

  return (
    <section className="card" id={plan ? 'goals' : undefined}>
      <div className="card-header">
        <h2 className="t-h3 c-1">Goals</h2>
        <div className="card-actions">
          {!compact && <DateFilter value={due} options={DUE_WINDOWS} onChange={setDue} />}
          <Popover
            menuClassName="menu menu--filter filter-menu"
            menuStyle={{ width: compact ? 600 : 420 }}
            trigger={({ open, toggle }) => <FilterButton open={open} onClick={toggle} count={goalFilterCount} />}
          >
            {() => (
              <>
                <div className="menu-columns">
                  <div className="menu-column">
                    <p className="t-banner menu-heading">STATUS</p>
                    {STATUS_OPTIONS.map((o) => (
                      <MenuOption key={o} label={o} selected={status === o} onSelect={() => setStatus(o)} />
                    ))}
                  </div>
                  <div className="menu-column">
                    <p className="t-banner menu-heading">TYPE OF GOAL</p>
                    {CATEGORY_OPTIONS.map((o) => (
                      <MenuOption key={o} label={o} selected={category === o} onSelect={() => setCategory(o)} />
                    ))}
                  </div>
                  {compact && <DateColumn value={due} options={DUE_WINDOWS} onChange={setDue} />}
                </div>
                <div className="menu-divider" />
                <p className="t-banner menu-heading">SORT BY</p>
                <div className="menu-sort">
                  {SORTS.map((o) => (
                    <MenuOption key={o} label={o} selected={sort === o} onSelect={() => setSort(o)} />
                  ))}
                </div>
                <div className="menu-footer">
                  <button
                    type="button"
                    className="t-btn c-accent"
                    onClick={() => {
                      clearGoalFilters();
                      setSort('Due date');
                    }}
                  >
                    Clear all
                  </button>
                  <p className="t-body-2 c-3">Applies as you select</p>
                </div>
              </>
            )}
          </Popover>
          <AddButton onClick={onAdd} />
        </div>
      </div>

      <FilterChips
        chips={[
          ...(status !== 'All goals' ? [{ label: status, onRemove: () => setStatus('All goals') }] : []),
          ...(category !== 'All types' ? [{ label: category, onRemove: () => setCategory('All types') }] : []),
          ...(dateOn ? [{ label: due, onRemove: () => setDue(state.due) }] : []),
        ]}
        onClear={clearGoalFilters}
      />

      {state.goals.length === 0 ? (
        <EmptyState
          icon="empty-target-24"
          title="No goals yet"
          lines={['Set a target like 25,000 wishlists by launch', 'and track it here automatically.']}
          action={<LinkButton label="Add a goal" onClick={onAdd} />}
        />
      ) : (
        <>
          {shown.length === 0 && filtered ? (
            <NoMatch
              title="No goals match this filter"
              lines={[
                status !== 'All goals' ? `Nothing is marked ${status}.` : `No ${category.toLowerCase()} goals yet.`,
                'Try another status or clear the filter.',
              ]}
              onClear={clearGoalFilters}
            />
          ) : (
            <div className={`tp-scroll ${plan ? 'tp-scroll--plan-goals' : 'tp-scroll--home'}`}>
              <div className="card-list">
                {shown.map((g) => (
                  <GoalRow key={g.id} goal={g} onOpen={() => onOpen(g)} />
                ))}
                {shown.length === 0 && <p className="t-body-2 c-3 filter-empty">No goals due in the {due.toLowerCase()}.</p>}
              </div>
            </div>
          )}
          <div className="card-footer">
            <p className="t-body-2 c-3 nowrap">{`Showing ${shown.length} of ${goals.length}`}</p>
            {!plan && <LinkButton nav label="View all" onClick={() => navigate('/plan#goals')} />}
          </div>
        </>
      )}
    </section>
  );
}

/* ---------------- Events & Funds ---------------- */

export type OppRef = { kind: 'event' | 'fund'; id: string };

export interface OppItem extends OppRef {
  date: string;
  end?: string;
  title: string;
  where?: string;
  org?: string;
}

const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Aug 12, 2026" / "Aug 12–19, 2026" / "Aug 29 – Sep 1, 2026" (Figma v5 Event/Fund row). */
function rowDates(start: string, end?: string): string {
  const a = parseDate(start);
  const head = `${MON3[a.getUTCMonth()]} ${a.getUTCDate()}`;
  if (!end || end === start) return `${head}, ${a.getUTCFullYear()}`;
  const b = parseDate(end);
  return a.getUTCMonth() === b.getUTCMonth()
    ? `${head}–${b.getUTCDate()}, ${b.getUTCFullYear()}`
    : `${head} – ${MON3[b.getUTCMonth()]} ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
}

/** Listed events and funds that haven't passed yet, soonest first. */
export function upcomingOpps(state: AppState): OppItem[] {
  const events: OppItem[] = state.events
    .filter((e) => e.listed && daysFromToday(e.end ?? e.start) >= 0)
    .map((e) => ({ kind: 'event', id: e.id, date: e.start, end: e.end, title: e.name, where: e.where }));
  const funds: OppItem[] = state.funds
    .filter((f) => f.listed && daysFromToday(f.deadline) >= 0)
    .map((f) => ({ kind: 'fund', id: f.id, date: f.deadline, title: f.title, org: orgName(f.org) }));
  return [...events, ...funds].sort((a, b) => a.date.localeCompare(b.date));
}

/** Figma v5 "Event/Fund row": date tile, title, icon details, "in 6d" and a chevron. */
function EventFundRow({ item, onOpen }: { item: OppItem; onOpen: () => void }) {
  const days = daysFromToday(item.date);
  const soon = days <= 7;
  return (
    <button type="button" className="milestone-row opp-row ef-row" onClick={onOpen}>
      <div className={`date-tile ${soon ? 'date-tile--soon' : ''}`}>
        <span className="t-overview-header">{monthTag(item.date)}</span>
        <span className="t-h4">{dayOfMonth(item.date)}</span>
      </div>
      <div className="milestone-row__body">
        <p className="t-body c-1 opp-row__title">{item.title}</p>
        <div className="ef-row__meta t-body-2 c-2">
          {item.kind === 'event' ? (
            <>
              {item.where && (
                <span>
                  <Icon name="d-pin" size={16} />
                  {item.where}
                </span>
              )}
              <span>
                <Icon name="d-cal" size={16} />
                {rowDates(item.date, item.end)}
              </span>
            </>
          ) : (
            <>
              <span>
                <Icon name="d-cal" size={16} />
                {`Deadline ${rowDates(item.date)}`}
              </span>
              {item.org && (
                <span>
                  <Icon name="d-org" size={16} />
                  {item.org}
                </span>
              )}
            </>
          )}
        </div>
      </div>
      <p className={`t-body-2 nowrap ${soon ? 'c-warning' : 'c-1'}`}>{days === 0 ? 'Today' : days < 0 ? 'Now' : `in ${days}d`}</p>
      <Icon name="chev-right" size={20} tint className="row-chev" />
    </button>
  );
}

const OPP_KINDS = ['All', 'Events', 'Funds'] as const;
type OppKindFilter = (typeof OPP_KINDS)[number];

/** Figma Home v5 "Events & Funds": listed events and funds, Filter (All / Events / Funds), and Add opens the event & fund searcher. */
export function EventsFundsCard({ onOpen, onFind }: { onOpen: (o: OppRef) => void; onFind: (kind: 'all' | 'event' | 'fund') => void }) {
  const { state } = useStore();
  const navigate = useNavigate();
  const [kind, setKind] = useState<OppKindFilter>('All');
  const [due, setDue] = useState<DueWindow>(state.due);
  const compact = useCompactFilters();
  const dateOn = compact && due !== state.due;
  const clear = () => {
    setKind('All');
    if (compact) setDue(state.due);
  };
  const all = upcomingOpps(state);
  const items = all
    .filter((o) => daysFromToday(o.date) <= DUE_DAYS[due])
    .filter((o) => kind === 'All' || (kind === 'Events' ? o.kind === 'event' : o.kind === 'fund'));
  const shown = items.slice(0, 4);

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="t-h3 c-1">Events &amp; Funds</h2>
        <div className="card-actions">
          {!compact && <DateFilter value={due} options={DUE_WINDOWS} onChange={setDue} />}
          <Popover
            menuClassName={compact ? 'menu menu--filter filter-menu' : 'menu menu--list filter-menu'}
            menuStyle={{ width: compact ? 420 : 260 }}
            trigger={({ open, toggle }) => <FilterButton open={open} onClick={toggle} count={(kind !== 'All' ? 1 : 0) + (dateOn ? 1 : 0)} />}
          >
            {(close) =>
              compact ? (
                <>
                  <div className="menu-columns">
                    <div className="menu-column">
                      <p className="t-banner menu-heading">SHOW</p>
                      {OPP_KINDS.map((o) => (
                        <MenuOption key={o} label={o} selected={kind === o} onSelect={() => setKind(o)} />
                      ))}
                    </div>
                    <DateColumn value={due} options={DUE_WINDOWS} onChange={setDue} />
                  </div>
                  <div className="menu-footer">
                    <button type="button" className="t-btn c-accent" onClick={clear}>
                      Clear all
                    </button>
                    <p className="t-body-2 c-3">Applies as you select</p>
                  </div>
                </>
              ) : (
                OPP_KINDS.map((o) => (
                  <MenuOption
                    key={o}
                    label={o}
                    selected={kind === o}
                    onSelect={() => {
                      setKind(o);
                      close();
                    }}
                  />
                ))
              )
            }
          </Popover>
          {/* One searcher for events and funds, with its own All / Events / Funds and date filters. */}
          <AddButton onClick={() => onFind('all')} />
        </div>
      </div>

      <FilterChips
        chips={[
          ...(kind !== 'All' ? [{ label: kind, onRemove: () => setKind('All') }] : []),
          ...(dateOn ? [{ label: due, onRemove: () => setDue(state.due) }] : []),
        ]}
        onClear={clear}
      />

      {all.length === 0 ? (
        <EmptyState
          icon="empty-calendar-24"
          title="No events or funds yet"
          lines={['Find events to show your game at', 'and funds you can apply to.']}
          action={<LinkButton label="Find events & funds" onClick={() => onFind('all')} />}
        />
      ) : (
        <>
          {items.length === 0 && kind !== 'All' ? (
            <NoMatch
              title={`No ${kind.toLowerCase()} match this filter`}
              lines={[`No ${kind.toLowerCase()} are coming up in the ${due.toLowerCase()}.`, 'Try another option or clear the filter.']}
              onClear={clear}
            />
          ) : (
            <div className="tp-scroll tp-scroll--home">
              <div className="card-list card-list--tight">
                {shown.map((o) => (
                  <EventFundRow key={o.kind + o.id} item={o} onOpen={() => onOpen(o)} />
                ))}
                {shown.length === 0 && <p className="t-body-2 c-3 filter-empty">Nothing coming up in the {due.toLowerCase()}.</p>}
              </div>
            </div>
          )}
          <div className="card-footer">
            <p className="t-body-2 c-3 nowrap">{`Showing ${shown.length} of ${items.length}`}</p>
            <LinkButton nav label="View all" onClick={() => navigate('/plan#events-funds')} />
          </div>
        </>
      )}
    </section>
  );
}

/* ---------------- Conversion points ---------------- */

const FUNNEL_WIDTHS = [100, (420 / 586) * 100, (282 / 586) * 100, (231 / 586) * 100, (198 / 586) * 100];

/** Figma Funnel hover tooltips (Stage 1-5): label, rate label, change vs last month, top source. */
const FUNNEL_TIPS = [
  { total: 'Total impressions', rate: 'Share of funnel', change: 8.2, source: 'TikTok (58%)' },
  { total: 'Store + profile clicks', rate: 'From impressions', change: 0.6, source: 'Steam (46%)' },
  { total: 'Wishlists + follows', rate: 'From profile clicks', change: 1.4, source: 'TikTok (41%)' },
  { total: 'Paying patrons', rate: 'From wishlists', change: 0.3, source: 'Discord (62%)' },
  { total: 'Orders', rate: 'From wishlists', change: -0.2, source: 'Patreon (48%)' },
];

export function ConversionCard() {
  const { state } = useStore();
  const navigate = useNavigate();
  const [hovered, setHovered] = useState<number | null>(null);
  const [range, setRange] = useState<Range>(state.range);
  const live = state.connections.some((c) => c.connected) && state.touchpoints.length > 0;
  // Same numbers as the KPI cards for this range (wishlists + follows, patrons gained).
  const { impressions, clicks, wishlists, patrons, merch } = funnelFor(state, RANGE_DAYS[range]);
  const pct = (a: number, b: number) => `${(b ? (a / b) * 100 : 0).toFixed(1)}%`;
  const stages = [
    { name: 'Impressions', value: impressions, note: 'Baseline — top of conversion', rate: '100%' },
    { name: 'Profile / Store clicks', value: clicks, note: `${pct(clicks, impressions)} click-through from impressions`, rate: pct(clicks, impressions) },
    { name: 'Wishlist / Follow', value: wishlists, note: `${pct(wishlists, clicks)} conversion from clicks`, rate: pct(wishlists, clicks) },
    { name: 'Patreon Patrons', value: patrons, note: `${pct(patrons, wishlists)} paid conversion`, rate: pct(patrons, wishlists) },
    { name: 'Merch sales', value: merch, note: `${pct(merch, wishlists)} paid conversion`, rate: pct(merch, wishlists) },
  ];

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="t-h3 c-1">Conversion Points</h2>
        <div className="card-actions">
          <DateFilter value={range} options={RANGES} onChange={setRange} />
          <LinkButton nav label="View analytics" onClick={() => navigate('/analytics')} />
        </div>
      </div>
      <div className={`funnel ${live && hovered !== null ? 'has-hover' : ''}`} onMouseLeave={() => setHovered(null)}>
        {stages.map((s, i) => {
          const tip = FUNNEL_TIPS[i];
          return (
            <div
              key={s.name}
              className={`funnel-stage funnel-stage--${i + 1} ${live ? '' : 'is-empty'} ${hovered === i ? 'is-hovered' : ''}`}
              style={{ width: `${FUNNEL_WIDTHS[i]}%` }}
              onMouseEnter={() => live && setHovered(i)}
            >
              <div className="funnel-stage__top t-body">
                <span>{s.name}</span>
                <span>{live ? formatNumber(s.value) : 0}</span>
              </div>
              <p className="t-body-2">{live ? s.note : 'No data yet'}</p>
              {live && hovered === i && (
                <div className={`funnel-tip ${i < 2 ? 'funnel-tip--below' : 'funnel-tip--side'}`} role="tooltip">
                  <span className="funnel-tip__caret" />
                  <p className="t-h4 c-1">{s.name}</p>
                  <div className="funnel-tip__row t-body-2">
                    <span className="c-2">{tip.total}</span>
                    <span className="t-btn c-1">{formatNumber(s.value)}</span>
                  </div>
                  <div className="funnel-tip__row t-body-2">
                    <span className="c-2">{tip.rate}</span>
                    <span className="t-btn c-1">{s.rate}</span>
                  </div>
                  <div className="funnel-tip__row t-body-2">
                    <span className="c-2">vs last month</span>
                    <span className={`t-btn ${tip.change >= 0 ? 'c-positive' : 'c-negative'}`}>
                      {tip.change >= 0 ? '▲' : '▼'} {Math.abs(tip.change).toFixed(1)}%
                    </span>
                  </div>
                  <div className="funnel-tip__row t-body-2">
                    <span className="c-2">Top source</span>
                    <span className="t-btn c-1">{tip.source}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- Activity Feed (touchpoints) ---------------- */

const TP_TYPES = ['All types', 'Short-form', 'Press', 'Storefront', 'Event'] as const;
const TP_PLATFORMS = ['All platforms', 'TikTok', 'Instagram', 'YouTube', 'Steam'] as const;
export const THUMB_ICON = { press: 'tp-press', storefront: 'tp-storefront', community: 'tp-community', megaphone: 'tp-megaphone' } as const;

export function TouchpointRow({ t, onOpen, className = '', trailing }: { t: Touchpoint; onOpen: () => void; className?: string; trailing?: React.ReactNode }) {
  return (
    <button type="button" className={`tp-row ${className}`} onClick={onOpen}>
      {t.thumb === 'video' ? (
        <div className="tp-thumb tp-thumb--video" />
      ) : (
        <div className="tp-thumb">
          <Icon name={THUMB_ICON[t.thumb]} size={20} />
        </div>
      )}
      <div className="tp-row__body">
        <div className="tp-row__text">
          <p className="t-banner c-1 pre">{`${t.kind.toUpperCase()}${SEP}${t.platform.toUpperCase()}`}</p>
          <p className="t-body c-1">{t.title}</p>
          <p className="t-body-2 c-1 pre">{t.stats}</p>
        </div>
        <p className="t-body-2 c-2 nowrap">{formatAgo(t.date, t.hoursAgo)}</p>
      </div>
      {trailing ?? <Icon name="chev-right" size={20} tint className="row-chev" />}
    </button>
  );
}

export function TouchpointsCard({ onAdd, onOpen, id }: { onAdd: () => void; onOpen: (t: Touchpoint) => void; id?: string }) {
  const { state } = useStore();
  const [type, setType] = useState<(typeof TP_TYPES)[number]>('All types');
  const [platform, setPlatform] = useState<(typeof TP_PLATFORMS)[number]>('All platforms');
  const [range, setRange] = useState<Range>(state.range);
  const compact = useCompactFilters();
  const dateOn = compact && range !== state.range;
  const clearTpFilters = () => {
    setType('All types');
    setPlatform('All platforms');
    if (compact) setRange(state.range);
  };
  const list = state.touchpoints
    .filter((t) => inRange(t, RANGE_DAYS[range]))
    .filter((t) => type === 'All types' || t.kind === type)
    .filter((t) => platform === 'All platforms' || t.platform === platform)
    .sort((a, b) => b.date.localeCompare(a.date) || (a.hoursAgo ?? 24) - (b.hoursAgo ?? 24));

  return (
    <section className="card" id={id}>
      <div className="card-header">
        <h2 className="t-h3" style={{ color: '#000' }}>
          Activity Feed
        </h2>
        <div className="card-actions">
          {!compact && <DateFilter value={range} options={RANGES} onChange={setRange} />}
          <Popover
            menuClassName="menu menu--filter filter-menu"
            menuStyle={{ width: compact ? 640 : 440 }}
            trigger={({ open, toggle }) => (
              <FilterButton
                open={open}
                onClick={toggle}
                count={(type !== 'All types' ? 1 : 0) + (platform !== 'All platforms' ? 1 : 0) + (dateOn ? 1 : 0)}
              />
            )}
          >
            {() => (
              <>
                <div className="menu-columns">
                  <div className="menu-column">
                    <p className="t-banner menu-heading">TYPE</p>
                    {TP_TYPES.map((o) => (
                      <MenuOption key={o} label={o} selected={type === o} onSelect={() => setType(o)} />
                    ))}
                  </div>
                  <div className="menu-column">
                    <p className="t-banner menu-heading">PLATFORM</p>
                    {TP_PLATFORMS.map((o) => (
                      <MenuOption key={o} label={o} selected={platform === o} onSelect={() => setPlatform(o)} />
                    ))}
                  </div>
                  {compact && <DateColumn value={range} options={RANGES} onChange={setRange} />}
                </div>
                <div className="menu-footer">
                  <button type="button" className="t-btn c-accent" onClick={clearTpFilters}>
                    Clear all
                  </button>
                  <p className="t-body-2 c-3">{compact ? 'Applies as you select' : 'Dates use the date filter'}</p>
                </div>
              </>
            )}
          </Popover>
          {/* Touchpoints are managed on Connect: a link like "View analytics", not an Add button. */}
          <LinkButton nav label="View connections" onClick={onAdd} />
        </div>
      </div>

      <FilterChips
        chips={[
          ...(type !== 'All types' ? [{ label: type, onRemove: () => setType('All types') }] : []),
          ...(platform !== 'All platforms' ? [{ label: platform, onRemove: () => setPlatform('All platforms') }] : []),
          ...(dateOn ? [{ label: range, onRemove: () => setRange(state.range) }] : []),
        ]}
        onClear={clearTpFilters}
      />

      {state.touchpoints.length === 0 ? (
        <EmptyState
          icon="empty-plus-24"
          title="Add your first connection"
          lines={['Add a post, press piece or store update', 'to start seeing what drives wishlists.']}
          action={<LinkButton nav label="View connections" onClick={onAdd} />}
        />
      ) : list.length === 0 && (type !== 'All types' || platform !== 'All platforms') ? (
        <NoMatch
          title="No connections match this filter"
          lines={[`Nothing from the ${range.toLowerCase()} matches.`, 'Try another type or platform, or clear the filter.']}
          onClear={clearTpFilters}
        />
      ) : (
        <div className="tp-scroll">
          <div className="card-list">
            {list.map((t) => (
              <TouchpointRow key={t.id} t={t} onOpen={() => onOpen(t)} />
            ))}
            {list.length === 0 && <p className="t-body-2 c-3 filter-empty">No connections in the {range.toLowerCase()}.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
