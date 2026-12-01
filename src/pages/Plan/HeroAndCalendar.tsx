import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { daysFromToday, formatNumber, monthCells, MONTHS_LONG, parseDate, TODAY } from '../../lib/dates';
import { Icon } from '../../lib/icons';
import { useClickOutside } from '../../lib/useClickOutside';
import { goalCurrent, goalPercent, goalStatus } from '../../state/selectors';
import { useStore } from '../../state/store';
import type { Goal, GoalType } from '../../state/types';
import { CAL_KINDS, barTone, calendarItems, dayHeading, KIND_COLOR, longDate, nextUp, progressGoals, type CalItem, type CalKind } from './planData';
import { SEP } from '../../lib/meta';

/* ---------------- Next up hero (Figma Planner v5) ---------------- */

const PILL: Record<GoalType, string> = {
  'Steam wishlists': 'Steam Wishlist',
  'Discord members': 'Discord Members',
  'Patreon members': 'Patreon Members',
  'Press features': 'Press Features',
  'Short-form videos': 'Short-form Videos',
  'Newsletter subscribers': 'Newsletter Subs',
  Custom: 'Custom',
};

export function NextUpHero({
  onPickDate,
  onFind,
  onOpenGoal,
  onAddGoal,
}: {
  onPickDate: (iso: string) => void;
  onFind: (kind: 'event' | 'fund') => void;
  onOpenGoal: (g: Goal) => void;
  onAddGoal: () => void;
}) {
  const { state } = useStore();
  const next = nextUp(state);
  const goals = progressGoals(state);
  const days = next ? daysFromToday(next.date) : 0;

  return (
    <section className="hero">
      <div className="hero__left">
        {next ? (
          <>
            <p className="hero-heading">{`Next up: ${next.name}`}</p>
            <div className="hero-count">
              {days === 0 ? (
                <span className="hero-count__num">Today</span>
              ) : (
                <>
                  <span className="hero-count__num">{days}</span>
                  <span className="hero-count__days">{days === 1 ? 'Day' : 'Days'}</span>
                </>
              )}
            </div>
            <button type="button" className="hero-date" onClick={() => onPickDate(next.date)}>
              {longDate(next.date)}
            </button>
          </>
        ) : (
          <>
            <p className="hero-heading">Nothing coming up</p>
            <p className="t-body-2 hero-sub">Add an event or a fund and we’ll count down to it.</p>
            <div className="hero-actions">
              <button type="button" className="btn btn--primary t-btn" onClick={() => onFind('event')}>
                {'Find events + '}
              </button>
              <button type="button" className="btn btn--outline t-btn" onClick={() => onFind('fund')}>
                Find funds
              </button>
            </div>
          </>
        )}
      </div>
      <div className="hero__right">
        <p className="hero-heading">Goal progress</p>
        {goals.length === 0 ? (
          <div className="hero-empty-goals">
            <p className="t-h4 c-1">No goals in progress</p>
            <p className="t-body-2 c-2">Goals you add will show their progress here.</p>
            <button type="button" className="btn btn--link t-btn" onClick={onAddGoal}>
              Add a goal
              <Icon name="arrow-right-18" size={18} tint />
            </button>
          </div>
        ) : (
          <div className="hero-goals">
            {goals.map((g) => {
              const current = goalCurrent(state, g);
              const pct = goalPercent(current, g.target);
              return (
                <button type="button" className="hero-goal" key={g.id} title={g.title} onClick={() => onOpenGoal(g)}>
                  <span className="hero-pill">{PILL[g.type]}</span>
                  <span className="hero-value">
                    <span className="hero-value__num">{formatNumber(current)}</span>
                    <span className="hero-value__of">/ {formatNumber(g.target)}</span>
                  </span>
                  <span className="hero-bar">
                    <span className={barTone(goalStatus(state, g))} style={{ width: `${pct}%` }} />
                  </span>
                  <span className="hero-foot">
                    <span>{pct}% done</span>
                    <span>{`${formatNumber(Math.max(0, g.target - current))} to go`}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- Calendar ---------------- */

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thur', 'Fri', 'Sat'];

export function CalendarCard({
  selected,
  onSelect,
  view,
  onView,
  onOpenItem,
  onAdd,
}: {
  selected: string[];
  onSelect: (days: string[]) => void;
  view: { year: number; month: number };
  onView: (v: { year: number; month: number }) => void;
  onOpenItem: (item: CalItem) => void;
  onAdd: (kind: CalKind, iso: string) => void;
}) {
  const { state } = useStore();

  const items = useMemo(() => calendarItems(state), [state]);
  const byDay = useMemo(() => {
    const map = new Map<string, CalItem[]>();
    for (const i of items) map.set(i.date, [...(map.get(i.date) ?? []), i]);
    return map;
  }, [items]);

  const cells = monthCells(view.year, view.month);
  const todayDate = parseDate(TODAY);
  const awayFromToday = view.year !== todayDate.getUTCFullYear() || view.month !== todayDate.getUTCMonth();

  const shift = (delta: number) => {
    const d = new Date(Date.UTC(view.year, view.month + delta, 1));
    onView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };

  return (
    <section className="card cal-card" id="plan-calendar">
      <div className="cal-head">
        <MonthPicker view={view} onView={onView} />
        <div className="cal-head__right">
        {awayFromToday && (
          <button
            type="button"
            className="btn btn--outline t-btn back-today"
            onClick={() => {
              const t = parseDate(TODAY);
              onView({ year: t.getUTCFullYear(), month: t.getUTCMonth() });
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2V4C16.4183 4 20 7.58172 20 12C20 16.4183 16.4183 20 12 20C7.58172 20 4 16.4183 4 12C4 9.25022 5.38734 6.82447 7.50024 5.38451L7.5 8H9.5V2L3.5 2V4L5.99918 3.99989C3.57075 5.82434 2 8.72873 2 12Z" />
            </svg>
            Back to today
          </button>
        )}
        <div className="cal-nav" role="group" aria-label="Change month">
          <button type="button" className="has-tip" aria-label="Previous month" onClick={() => shift(-1)}>
            <Icon name="chevron-right" size={20} className="flip-x" tint />
            <span className="tip">Last Month</span>
          </button>
          <button type="button" className="has-tip" aria-label="Next month" onClick={() => shift(1)}>
            <Icon name="chevron-right" size={20} tint />
            <span className="tip">Next Month</span>
          </button>
        </div>
        </div>
      </div>
      <div className="cal-weekdays">
        {WEEKDAY_HEADERS.map((d) => (
          <p key={d} className="t-h4">
            {d}
          </p>
        ))}
      </div>
      <div className="cal-grid-wrap">
      <div className="cal-grid">
        {cells.map(({ iso, inMonth }, idx) => {
          const dayItems = inMonth ? byDay.get(iso) ?? [] : [];
          const isSel = selected.includes(iso);
          const kinds = [...new Set(dayItems.map((i) => i.kind))];
          const body = (
            <>
              <span className="t-body cal-day__num">{parseDate(iso).getUTCDate()}</span>
              {kinds.length > 0 && (
                <span className="cal-dots">
                  {kinds.map((k) => (
                    <span key={k} className="cal-dot" style={{ background: KIND_COLOR[k] }} />
                  ))}
                </span>
              )}
            </>
          );

          // Figma: a greyed day from another month only switches the month.
          if (!inMonth) {
            return (
              <button
                type="button"
                key={iso}
                className="cal-day is-other"
                onClick={() => {
                  const d = parseDate(iso);
                  onView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
                }}
              >
                {body}
              </button>
            );
          }
          return (
            <DayCell
              key={iso}
              iso={iso}
              items={dayItems}
              selected={isSel}
              isToday={iso === TODAY}
              alignRight={idx % 7 >= 4}
              below={idx < 14}
              onToggle={() => onSelect(isSel ? [] : [iso])}
              onClose={() => onSelect([])}
              onOpenItem={onOpenItem}
              onAdd={(kind) => {
                onSelect([]);
                onAdd(kind, iso);
              }}
            >
              {body}
            </DayCell>
          );
        })}
      </div>
      </div>

      <div className="legend">
        {CAL_KINDS.map((k) => (
          <span key={k.kind} className="legend-tag t-body">
            <span className="legend-dot" style={{ background: k.color }} />
            {k.label}
          </span>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Day cell with hover / selected preview ---------------- */

const ADD_OPTIONS: { kind: CalKind; label: string }[] = [
  { kind: 'goal', label: 'Goal' },
  { kind: 'event', label: 'Event' },
  { kind: 'fund', label: 'Fund' },
];

function DayCell({
  iso,
  items,
  selected,
  isToday,
  alignRight,
  below,
  onToggle,
  onClose,
  onOpenItem,
  onAdd,
  children,
}: {
  iso: string;
  items: CalItem[];
  selected: boolean;
  isToday: boolean;
  alignRight: boolean;
  /** Top two rows: open below the day so the card doesn't cover the month header. */
  below: boolean;
  onToggle: () => void;
  onClose: () => void;
  onOpenItem: (item: CalItem) => void;
  onAdd: (kind: CalKind) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);
  const [adding, setAdding] = useState(false);
  const closeAll = useCallback(() => {
    setAdding(false);
    onClose();
  }, [onClose]);
  useClickOutside(ref, selected, closeAll);

  // Hover previews days that have something on them; a selected day always shows its card.
  const showPreview = selected || (hover && items.length > 0);
  const cls = ['cal-day', items.length ? 'has-items' : '', isToday ? 'is-today' : '', selected ? 'is-selected' : '', showPreview && !selected ? 'is-hover' : ''].join(' ');

  return (
    <div className="cal-cell" ref={ref} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button
        type="button"
        id={`day-card-${iso}`}
        className={cls}
        aria-pressed={selected}
        aria-current={isToday ? 'date' : undefined}
        onClick={() => {
          setAdding(false);
          onToggle();
        }}
      >
        {children}
      </button>

      {showPreview && (
        <div className={`day-pop ${alignRight ? 'day-pop--right' : ''} ${below ? 'day-pop--below' : ''}`}>
          <div className="day-pop__card" role="dialog" aria-label={dayHeading(iso)}>
            <p className="day-pop__title">{dayHeading(iso)}</p>
            {items.length === 0 ? (
              <p className="day-pop__none">Nothing on this day yet.</p>
            ) : (
              <div className="day-pop__items">
                {items.map((i) => (
                  <button
                    type="button"
                    key={i.kind + i.refId}
                    className="day-pop__item"
                    title={i.sub}
                    onClick={() => {
                      closeAll();
                      onOpenItem(i);
                    }}
                  >
                    <span className="legend-dot" style={{ background: KIND_COLOR[i.kind] }} />
                    <span className="day-pop__label">{i.label}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="day-pop__foot">
              <span>{selected ? 'Click to unselect' : 'Click to select'}</span>
              {selected && (
                <button type="button" className="btn btn--primary t-btn" aria-expanded={adding} onClick={() => setAdding((v) => !v)}>
                  {'Add + '}
                </button>
              )}
            </div>
          </div>

          {selected && adding && (
            <div className="day-pop__card day-add" role="menu">
              <p className="day-add__title">What do you want to add?</p>
              <div className="day-add__grid">
                {ADD_OPTIONS.map((o) => (
                  <button type="button" role="menuitem" key={o.kind} className="day-add__opt" onClick={() => onAdd(o.kind)}>
                    <span className="legend-dot" style={{ background: KIND_COLOR[o.kind] }} />
                    {o.label}
                  </button>
                ))}
              </div>
              <div className="day-add__actions">
                <button type="button" className="btn btn--outline t-btn" onClick={() => setAdding(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- Month / year picker ---------------- */

const PICK_YEARS = Array.from({ length: 9 }, (_, i) => parseDate(TODAY).getUTCFullYear() - 3 + i);

function MonthPicker({ view, onView }: { view: { year: number; month: number }; onView: (v: { year: number; month: number }) => void }) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(view.year);
  const ref = useRef<HTMLDivElement>(null);
  const yearsRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, open, close);
  const today = parseDate(TODAY);

  useEffect(() => {
    // Scroll only the year list (not the page) so the picked year is in view.
    const list = yearsRef.current;
    const active = list?.querySelector<HTMLElement>('.is-active');
    if (open && list && active) list.scrollTop = Math.max(0, active.offsetTop - list.clientHeight / 2 + active.offsetHeight / 2);
  }, [open]);

  return (
    <div className="month-pick" ref={ref}>
      <button
        type="button"
        className="month-pick__btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          setYear(view.year);
          setOpen((o) => !o);
        }}
      >
        <h2 className="t-h2">
          {MONTHS_LONG[view.month]}, {view.year}
        </h2>
        <Icon name="chevron-down" size={20} className={open ? 'rotate-180' : ''} />
      </button>

      {open && (
        <div className="month-pick__menu" role="dialog" aria-label="Pick month and year">
          <div className="month-pick__years" ref={yearsRef}>
            <p className="month-pick__label">YEAR</p>
            {PICK_YEARS.map((y) => (
              <button type="button" key={y} className={`month-pick__year ${y === year ? 'is-active' : ''}`} onClick={() => setYear(y)}>
                {y}
              </button>
            ))}
          </div>
          <div className="month-pick__months">
            <p className="month-pick__label">MONTH{SEP}{year}</p>
            <div className="month-pick__grid">
              {MONTHS_LONG.map((m, i) => {
                const isView = year === view.year && i === view.month;
                const isNow = year === today.getUTCFullYear() && i === today.getUTCMonth();
                return (
                  <button
                    type="button"
                    key={m}
                    className={`month-pick__month ${isView ? 'is-active' : ''} ${isNow && !isView ? 'is-now' : ''}`}
                    onClick={() => {
                      onView({ year, month: i });
                      setOpen(false);
                    }}
                  >
                    {m.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
