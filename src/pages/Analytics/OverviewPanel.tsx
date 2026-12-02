import { useNavigate } from 'react-router-dom';
import { dayOfMonth, daysFromToday, formatAgo, monthTag } from '../../lib/dates';
import { Icon } from '../../lib/icons';
import { joinMeta, metaParts } from '../../lib/meta';
import { goalCurrent, goalPercent } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { Goal, Touchpoint } from '../../state/types';
import { upcomingOpps, type OppRef } from '../Home/Cards';
import { TP_THUMB } from './analyticsData';

/** Which dialog the Analytics page has open (goal / event or fund / Find / touchpoint overlay). */
export type Open =
  | { kind: 'goal'; goal: Goal }
  | { kind: 'opp'; opp: OppRef }
  | { kind: 'find'; what: 'all' | 'event' | 'fund' }
  | { kind: 'touchpoint'; t: Touchpoint }
  | null;

function Placeholder({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" className={`ov-placeholder ${className}`} onClick={onClick} aria-label="Add">
      +
    </button>
  );
}

/**
 * Left "Overview" panel: next goals, upcoming events & funds and the latest activity (touchpoints).
 * Clicking a row opens its dialog. Same sections and links as Home / Plan (Figma v5).
 */
export function OverviewPanel({
  onClose,
  onOpen,
  highlight = 0,
}: {
  onClose: () => void;
  onOpen: (o: Open) => void;
  /** Key Metrics edit clicks: above 0, the goal cards briefly get a purple outline (replays on each click). */
  highlight?: number;
}) {
  const hl = highlight > 0 ? 'is-highlight' : '';
  const { state } = useStore();
  const navigate = useNavigate();
  // Goals without a due date go last.
  const goals = [...state.goals]
    .filter((g) => !g.completedAt)
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'))
    .slice(0, 3);
  // Milestones were removed with Figma v5: the overview shows the next events and funds instead.
  const opps = upcomingOpps(state).slice(0, 3);
  // Up to 4 activity rows; shorter screens show 3 or 2 (CSS container queries in analytics.css).
  const updates = [...state.touchpoints].sort((a, b) => b.date.localeCompare(a.date) || (a.hoursAgo ?? 24) - (b.hoursAgo ?? 24)).slice(0, 4);

  const head = (title: string, link: string, to: string) => (
    <div className="ov-section__head">
      <h3 className="t-h4 c-1">{title}</h3>
      <button type="button" className="ov-link link-nav t-btn" onClick={() => navigate(to)}>
        {link}
      </button>
    </div>
  );

  return (
    // The slot keeps the panel's 350px space in the page layout; the panel itself is fixed to the window.
    <div className="ov-slot">
    <aside className="card ov">
      <div className="card-header">
        <h2 className="t-h3 c-1">Overview</h2>
        <button type="button" className="close-btn" aria-label="Close overview" onClick={onClose}>
          <Icon name="close-16" size={16} tint />
        </button>
      </div>

      <div className="ov-scroll">
        {/* Re-keyed on each Key Metrics edit click so the outline animation starts over. */}
        <section className="ov-section" key={highlight}>
          {head('Goals', 'View all', '/plan#goals')}
          {goals.length === 0
            ? [0, 1, 2].map((i) => <Placeholder key={i} className={hl} onClick={() => navigate('/plan#goals')} />)
            : goals.map((g) => (
                <button type="button" key={g.id} className={`ov-card ${hl}`} onClick={() => onOpen({ kind: 'goal', goal: g })}>
                  <span className={`ov-date ${g.due && daysFromToday(g.due) <= 7 ? 'ov-date--soon' : ''}`}>
                    <span>{g.due ? monthTag(g.due) : 'NO'}</span>
                    <b>{g.due ? String(dayOfMonth(g.due)).padStart(2, '0') : 'DATE'}</b>
                  </span>
                  <span className="ov-card__text">
                    <span className="t-btn c-1 ov-ellipsis">{g.title}</span>
                    <span className="t-body-2 c-2 ov-ellipsis">
                      {goalCurrent(state, g).toLocaleString('en-US')} / {g.target.toLocaleString('en-US')}
                    </span>
                  </span>
                  <span className="t-btn c-2 nowrap">{goalPercent(goalCurrent(state, g), g.target)}%</span>
                </button>
              ))}
        </section>

        <section className="ov-section">
          {head('Events & Funds', 'View all', '/plan#events-funds')}
          {opps.length === 0
            ? [0, 1, 2].map((i) => <Placeholder key={i} onClick={() => onOpen({ kind: 'find', what: 'all' })} />)
            : opps.map((o) => {
                const days = daysFromToday(o.date);
                return (
                  <button type="button" key={o.kind + o.id} className="ov-card" onClick={() => onOpen({ kind: 'opp', opp: { kind: o.kind, id: o.id } })}>
                    <span className={`ov-date ${days <= 7 ? 'ov-date--soon' : ''}`}>
                      <span>{monthTag(o.date)}</span>
                      <b>{dayOfMonth(o.date)}</b>
                    </span>
                    <span className="ov-card__text">
                      <span className="t-btn c-1 ov-ellipsis">{o.title}</span>
                      <span className="t-body-2 c-2 ov-ellipsis">{joinMeta(o.kind === 'event' ? 'Event' : 'Fund', o.kind === 'event' ? o.where : o.org)}</span>
                    </span>
                    <span className="t-btn c-2 nowrap">{days === 0 ? 'Today' : days < 0 ? 'Now' : `in ${days}d`}</span>
                  </button>
                );
              })}
        </section>

        <section className="ov-section ov-section--updates">
          {head('Activity Feed', 'View all', '/plan#activity-feed')}
          {updates.length === 0
            ? [0, 1, 2].map((i) => <Placeholder key={i} onClick={() => navigate('/connect')} />)
            : updates.map((t) => (
                <button type="button" key={t.id} className="ov-card" onClick={() => onOpen({ kind: 'touchpoint', t })}>
                  <span className="ov-icon">
                    <Icon name={TP_THUMB[t.thumb]} size={20} />
                  </span>
                  <span className="ov-card__text">
                    <span className="t-overview-header c-2 pre">{joinMeta(t.kind.toUpperCase(), t.platform.toUpperCase())}</span>
                    <span className="t-btn c-1 ov-ellipsis">{t.title}</span>
                    <span className="t-sub2 c-2 ov-ellipsis">{joinMeta(...metaParts(t.stats).slice(0, 2))}</span>
                  </span>
                  <span className="t-btn c-2 nowrap">{formatAgo(t.date, t.hoursAgo)}</span>
                </button>
              ))}
        </section>
      </div>
    </aside>
    </div>
  );
}
