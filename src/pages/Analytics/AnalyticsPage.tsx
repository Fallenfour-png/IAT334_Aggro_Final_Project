import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../components/shell/AppLayout';
import { MenuOption, Popover } from '../../components/ui/Menu';
import { daysBetween, TODAY } from '../../lib/dates';
import { Icon } from '../../lib/icons';
import { useStore } from '../../state/store';
import { GoalDialog } from '../Home/GoalDialog';
import { FindDialog, OppDetailsDialog } from '../Plan/Opportunities';
import { TouchpointDialog } from '../Home/TouchpointDialog';
import {
  buckets,
  cardFiltered,
  filterGroups,
  graphView,
  KEY_METRIC_SLOTS,
  keyMetrics,
  periodStart,
  presence,
  rangeLabel,
  rankingSections,
  sections,
  TIMEFRAME_DAYS,
  TIMEFRAMES,
  toggleFilter,
  touchpointSections,
  type FilterId,
  type GraphView,
  type MetricCardData,
  type Presence,
  type Section,
  type Timeframe,
  type TpSource,
} from './analyticsData';
import { CustomRangeDialog, type CustomPeriod } from './CustomRangeDialog';
import { Graph } from './Graph';
import { GraphFilters } from './GraphFilters';
import { CollapsibleGroup, MetricCard, MetricPlaceholder } from './MetricCard';
import { OverviewPanel, type Open } from './OverviewPanel';
import '../Home/home.css';
import './analytics.css';

/**
 * A card is greyed out ("Filtered") when its series is hidden in the filter legend.
 * Traffic only counts as filtered when traffic sources exist (not when none are set up yet).
 */
function seriesFiltered(view: GraphView, series: string | undefined, setup: Presence): boolean {
  if (series === 'wishlists') return !view.wl;
  if (series === 'members') return !view.dm;
  if (series === 'touchpoints') return view.allTpHidden;
  if (series === 'traffic') return setup.traffic.length > 0 && view.traffic === 0;
  return false;
}

/** "Oct 1" for the dropdown button; the year stays when the period spans two years. */
function shortDate(iso: string, withYear: boolean): string {
  return withYear ? rangeLabel(iso) : rangeLabel(iso).replace(/, \d{4}$/, '');
}

export function AnalyticsPage() {
  const { state } = useStore();
  const navigate = useNavigate();
  // The Overview sidebar starts collapsed; the chevron tab or the Key Metrics pencil opens it.
  const [overview, setOverview] = useState(false);
  // Counts Key Metrics edit clicks: each one opens the Overview and replays the goal cards' outline.
  const [highlight, setHighlight] = useState(0);
  const editInOverview = () => {
    setOverview(true);
    setHighlight((n) => n + 1);
  };
  const [timeframe, setTimeframe] = useState<Timeframe>('Last 7 days');
  const [hidden, setHidden] = useState<FilterId[]>([]);
  const [open, setOpen] = useState<Open>(null);
  // Custom Time Period: set from its overlay; while set it replaces the dropdown preset.
  const [custom, setCustom] = useState<CustomPeriod | null>(null);
  const [customOpen, setCustomOpen] = useState(false);

  // No connected apps: placeholder graph and empty states.
  const empty = !state.connections.some((c) => c.connected);
  const period = empty ? null : custom;
  // The timeframe is `days` days ending on `end` (today for the presets, End Date for a custom period).
  const end = period?.end ?? TODAY;
  // Whole calendar days, counting both the Start and End Date of a custom period.
  const days = empty ? 28 : period ? daysBetween(period.start, period.end) + 1 : TIMEFRAME_DAYS[timeframe];
  // Everything below is recomputed from `days` and `end`, so the dropdown updates the graph and every card.
  const data = useMemo(() => buckets(state, days, end), [state, days, end]);
  // What's set up (connected apps + goals) decides which chips, cards and sections exist.
  const setup = presence(state);
  const groups = filterGroups(setup);
  const view = graphView(hidden, state, days, setup, end);
  // Hidden chips take their Conversion Points amounts out of the key metrics (and the graph, via `view`).
  const metrics = keyMetrics(state, days, view.removed, setup, view.rateScale, view.trafficRateScale, end);
  const rankings = rankingSections(state, days, setup, end);
  const channelSections = touchpointSections(state, days, setup, end);
  const conversionSections = sections(state, days, setup, end);
  const spansYears = !!custom && custom.start.slice(0, 4) !== custom.end.slice(0, 4);
  // Master chips (Touchpoints / Traffic) switch their whole row on or off; see toggleFilter.
  const shownChips = groups.flat().map((c) => c.id);
  const toggle = (id: FilterId) => setHidden((h) => toggleFilter(h, id, shownChips));
  // Filter / Legend section in the Insights card: closed by default.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hasFilters = !empty && groups.length > 0;
  // Single cards the filters hide get the grey "(Filtered)" look (see cardFiltered).
  const isCardFiltered = (m: MetricCardData) => cardFiltered(m, view);

  return (
    <AppLayout crumbs={[{ label: 'Home', to: '/home' }, { label: 'Analytics' }]}>
      <main className={`page analytics ${overview ? '' : 'is-closed'}`}>
        {overview ? (
          <OverviewPanel
            highlight={highlight}
            onClose={() => {
              setOverview(false);
              // Reopening with the chevron tab then shows no outline.
              setHighlight(0);
            }}
            onOpen={setOpen}
          />
        ) : (
          <button type="button" className="ov-open" aria-label="Open overview" onClick={() => setOverview(true)}>
            <Icon name="chevron-right" size={20} tint />
          </button>
        )}

        <div className="an-main">
          {/* Insights bar: title, active period, timeframe dropdown, new touchpoint.
              Wrapped in a sticky background band so cards scroll out of sight under it. */}
          <div className="an-sticky">
          <section className="card an-bar">
            <div className="an-bar__row">
            <div className="an-bar__title">
              <h1 className="t-h3 c-1">Insights</h1>
              <span className="divider-v" />
              <p className="t-body c-2 nowrap">
                {/* Custom: Start through End Date. Presets match the graph: first column's date through today. */}
                {rangeLabel(period?.start ?? data[0]?.start ?? periodStart(days, end))} – {rangeLabel(end)}
              </p>
            </div>
            <div className="card-actions">
              {!empty && (
                <Popover
                  menuClassName="menu menu--list range-menu an-range-menu"
                  trigger={({ open: o, toggle: t }) => (
                    <button type="button" className="range-btn" aria-expanded={o} onClick={t}>
                      <span className="t-btn">
                        {custom ? `${shortDate(custom.start, spansYears)} – ${shortDate(custom.end, spansYears)}` : timeframe}
                      </span>
                      <Icon name="chevron-down" size={16} tint />
                    </button>
                  )}
                >
                  {(close) => (
                    <>
                      {TIMEFRAMES.map((t) => (
                        <MenuOption
                          key={t}
                          label={t}
                          selected={custom ? t === 'Custom' : t === timeframe}
                          onSelect={() => {
                            close();
                            // Custom opens its overlay (prefilled when a period is set); presets replace it.
                            if (t === 'Custom') {
                              setCustomOpen(true);
                            } else {
                              setCustom(null);
                              setTimeframe(t);
                            }
                          }}
                        />
                      ))}
                      {custom && (
                        <MenuOption
                          label="Reset custom period"
                          onSelect={() => {
                            close();
                            setCustom(null);
                            setTimeframe('Last 7 days');
                          }}
                        />
                      )}
                    </>
                  )}
                </Popover>
              )}
              <button type="button" className="icon-btn" aria-label="New touchpoint" title="New touchpoint" onClick={() => navigate('/connect')}>
                <Icon name="plus-12" size={12} />
              </button>
            </div>
            </div>
            {hasFilters && (
              <GraphFilters
                groups={groups}
                hidden={hidden}
                onToggle={toggle}
                onReset={() => setHidden([])}
                open={filtersOpen}
                onToggleOpen={() => setFiltersOpen((o) => !o)}
              />
            )}
          </section>
          </div>

          {/* Key Metrics: cards and graph */}
          <section className="card">
            <div className="card-header">
              <h2 className="t-h4 c-1">Key Metrics</h2>
              <button type="button" className="icon-btn an-edit" aria-label="Edit key metrics" title="Edit in Overview" onClick={editInOverview}>
                <Icon name="edit-sm" size={14} />
              </button>
            </div>

            {/* A new game's data is filled in when the Home welcome checklist is finished, so until
                then connected apps show their cards with no numbers yet. */}
            {!empty && state.project?.setupDone === false && (
              <div className="an-setup-note">
                <p className="t-body-2 c-2">Finish setting up on Home to start pulling in your data.</p>
                <button type="button" className="btn btn--link link-nav t-btn" onClick={() => navigate('/home')}>
                  Go to Home
                  <Icon name="arrow-right-18" size={18} tint />
                </button>
              </div>
            )}

            {empty ? (
              <div className="empty-state" style={{ minHeight: 'calc(160 * var(--u))' }}>
                <div className="empty-state__icon">
                  <Icon name="empty-plus-24" size={24} />
                </div>
                <p className="t-h4 c-1">No metrics yet</p>
                <p className="t-body-2 c-2">Connect Steam, Discord or a social account to start tracking.</p>
                <button type="button" className="btn btn--link t-btn" onClick={() => navigate('/connect')}>
                  Go to Connect
                  <Icon name="arrow-right-18" size={18} />
                </button>
              </div>
            ) : (
              <div className="m-grid m-grid--4">
                {metrics.map((m) => (
                  <MetricCard key={m.label} m={m} filtered={seriesFiltered(view, m.series, setup)} />
                ))}
                {/* Empty slots: "+" cards that open the Overview, where goals are set. */}
                {Array.from({ length: Math.max(0, KEY_METRIC_SLOTS - metrics.length) }, (_, i) => (
                  <MetricPlaceholder key={`add-${i}`} onClick={editInOverview} />
                ))}
              </div>
            )}

            <Graph data={data} view={view} empty={empty} onOpenTouchpoint={(t) => setOpen({ kind: 'touchpoint', t })} />
          </section>

          {/* Re-ranks with the timeframe: shares come from the posts in the period (periodSources). */}
          {!empty && rankings.length > 0 && (
            <CollapsibleGroup
              title="Performance Rankings"
              sections={rankings}
              isFiltered={() => false}
              isCardFiltered={isCardFiltered}
              note="**Est. Based on UTM Traffic / # of x gained that day**"
            />
          )}
          {!empty && conversionSections.length > 0 && (
            <CollapsibleGroup
              title="Conversion Points"
              sections={conversionSections}
              isFiltered={(s: Section) => seriesFiltered(view, s.series, setup)}
              isCardFiltered={isCardFiltered}
              note="**Est. Based on UTM Traffic / # of x gained that day**"
            />
          )}
          {!empty && channelSections.length > 0 && (
            <CollapsibleGroup
              title="Touchpoint Channels"
              sections={channelSections}
              isFiltered={(s: Section) => view.isTpSourceHidden(s.id as TpSource)}
              isCardFiltered={isCardFiltered}
              note="**Est. Based on UTM Traffic / # of x gained that day**"
            />
          )}
        </div>
      </main>

      {customOpen && (
        <CustomRangeDialog
          initial={custom}
          onClose={() => setCustomOpen(false)}
          onApply={(p) => {
            setCustom(p);
            setCustomOpen(false);
          }}
        />
      )}
      {open?.kind === 'goal' && <GoalDialog key={open.goal.id} goal={open.goal} onClose={() => setOpen(null)} />}
      {/* Events & Funds rows open the same dialogs as Home / Plan. */}
      {open?.kind === 'opp' && <OppDetailsDialog opp={open.opp} onClose={() => setOpen(null)} onViewMore={(what) => setOpen({ kind: 'find', what })} />}
      {open?.kind === 'find' && <FindDialog kind={open.what} onClose={() => setOpen(null)} />}
      {open?.kind === 'touchpoint' && <TouchpointDialog touchpoint={open.t} onClose={() => setOpen(null)} />}
    </AppLayout>
  );
}
