import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../lib/icons';
import { RANGE_DAYS } from '../../state/selectors';
import { useStore } from '../../state/store';
import { RANGES, type Range } from '../../state/types';
import { FilterButton, FilterChips, MenuOption, Popover } from '../../components/ui/Menu';
import { DateColumn, DateFilter, LinkButton, TouchpointRow, useCompactFilters } from '../Home/Cards';
import { inRange } from '../Home/HeaderSection';
import { MetricTile, TouchpointEditDialog, touchpointMetrics } from '../Home/TouchpointDialog';

function EmptyBlock({ icon, title, lines, action }: { icon: string; title: string; lines: string[]; action?: React.ReactNode }) {
  return (
    <div className="empty-state plan-empty-list">
      <div className="empty-state__icon">
        <Icon name={icon} size={24} />
      </div>
      <p className="t-h4 c-1">{title}</p>
      <p className="t-body-2 c-2">
        {lines.map((l, i) => (
          <span key={l}>
            {l}
            {i < lines.length - 1 && <br />}
          </span>
        ))}
      </p>
      {action}
    </div>
  );
}

const TP_TYPES = ['All types', 'Short-form', 'Press', 'Storefront', 'Event'] as const;
const TP_PLATFORMS = ['All platforms', 'TikTok', 'Instagram', 'YouTube', 'Steam'] as const;

/** Planner v5 "Activity Feed": touchpoints, each expanding inline to its analytics. Same filters as Home's Activity Feed. */
export function PlanTouchpoints() {
  const { state } = useStore();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = state.touchpoints.find((touchpoint) => touchpoint.id === editingId);
  const [type, setType] = useState<(typeof TP_TYPES)[number]>('All types');
  const [platform, setPlatform] = useState<(typeof TP_PLATFORMS)[number]>('All platforms');
  const [range, setRange] = useState<Range>(state.range);
  const compact = useCompactFilters();
  const dateOn = compact && range !== state.range;
  const clear = () => {
    setType('All types');
    setPlatform('All platforms');
    if (compact) setRange(state.range);
  };
  const toConnect = () => navigate('/connect');
  const list = state.touchpoints
    .filter((t) => inRange(t, RANGE_DAYS[range]))
    .filter((t) => type === 'All types' || t.kind === type)
    .filter((t) => platform === 'All platforms' || t.platform === platform)
    .sort((a, b) => b.date.localeCompare(a.date) || (a.hoursAgo ?? 24) - (b.hoursAgo ?? 24));

  return (
    <section className="card" style={{ minHeight: 564 }}>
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
                  <button type="button" className="t-btn c-accent" onClick={clear}>
                    Clear all
                  </button>
                  <p className="t-body-2 c-3">{compact ? 'Applies as you select' : 'Dates use the date filter'}</p>
                </div>
              </>
            )}
          </Popover>
          <LinkButton label="View touchpoints" onClick={toConnect} />
        </div>
      </div>

      <FilterChips
        chips={[
          ...(type !== 'All types' ? [{ label: type, onRemove: () => setType('All types') }] : []),
          ...(platform !== 'All platforms' ? [{ label: platform, onRemove: () => setPlatform('All platforms') }] : []),
          ...(dateOn ? [{ label: range, onRemove: () => setRange(state.range) }] : []),
        ]}
        onClear={clear}
      />

      {state.touchpoints.length === 0 ? (
        <EmptyBlock
          icon="empty-plus-24"
          title="Log your first touchpoint"
          lines={['Add a post, press piece or store update', 'to start seeing what drives wishlists.']}
          action={<LinkButton label="View touchpoints" onClick={toConnect} />}
        />
      ) : list.length === 0 ? (
        <EmptyBlock
          icon="search-16"
          title="No touchpoints match this filter"
          lines={[`Nothing from the ${range.toLowerCase()} matches.`, 'Try another date, type or platform, or clear the filter.']}
          action={
            <button
              type="button"
              className="btn btn--link t-btn"
              onClick={() => {
                clear();
                setRange(state.range);
              }}
            >
              Clear filter
              <Icon name="arrow-right-18" size={18} tint />
            </button>
          }
        />
      ) : (
        <div className="plan-list">
          {list.map((t) => {
            const open = expanded === t.id;
            return (
              <div key={t.id}>
                <TouchpointRow
                  t={t}
                  className={open ? 'expand-head' : ''}
                  onOpen={() => setExpanded(open ? null : t.id)}
                  trailing={<Icon name="chev-right" size={20} tint className={`row-chev ${open ? 'rotate-90' : ''}`} />}
                />
                {open && (
                  <div className="expand-body">
                    <div className="tp-expand-head">
                      <p className="expand-label" style={{ paddingTop: 0 }}>
                        ANALYTICS
                      </p>
                      <button type="button" className="edit-tp-btn has-tip" aria-label="Edit touchpoint" onClick={() => setEditingId(t.id)}>
                        <Icon name="edit-14" size={16} tint />
                        <span className="tip">Edit Touchpoint</span>
                      </button>
                    </div>
                    <div className="tp-metrics">
                      {touchpointMetrics(t).map((m) => (
                        <MetricTile key={m.label + m.value} m={m} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {editing && <TouchpointEditDialog key={editing.id} touchpoint={editing} onClose={() => setEditingId(null)} />}
    </section>
  );
}
