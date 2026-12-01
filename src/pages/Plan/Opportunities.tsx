import { useState } from 'react';
import { daysFromToday, dayOfMonth, monthTag } from '../../lib/dates';
import { Icon } from '../../lib/icons';
import { DUE_DAYS } from '../../state/selectors';
import { useStore } from '../../state/store';
import { DUE_WINDOWS, type DueWindow, type EventItem, type Fund } from '../../state/types';
import { CloseButton, Dialog, FieldLabel, StackedConfirm, TextField } from '../../components/ui/Dialog';
import { FilterButton, FilterChips, MenuOption, Popover } from '../../components/ui/Menu';
import { dateRange, dueLabel, longDate, mediumDate, orgName, urgency } from './planData';
import { joinMeta } from '../../lib/meta';
import { DateColumn, DateFilter, useCompactFilters } from '../Home/Cards';
import { CustomOppDialog } from './CustomOppDialog';

export type Opp = { kind: 'fund'; id: string } | { kind: 'event'; id: string };

type OppRow = { id: string; date: string; end?: string; title: string; sub: string; group: string };

/** Plan "Funds" / "Events" (Figma "Upcoming Funds" / "Upcoming Events"): Filter + date filter (same as Home) + Add, then a scrolling list of date-tile rows. */
function OppListCard({
  title,
  rows,
  groupLabel,
  allLabel,
  emptyTitle,
  emptyLine,
  findLabel,
  onOpen,
  onFind,
}: {
  title: string;
  rows: OppRow[];
  groupLabel: string;
  allLabel: string;
  emptyTitle: string;
  emptyLine: string;
  findLabel: string;
  onOpen: (id: string) => void;
  onFind: () => void;
}) {
  const { state } = useStore();
  const [group, setGroup] = useState<string>(allLabel);
  const [due, setDue] = useState<DueWindow>(state.due);
  const compact = useCompactFilters();
  const dateOn = compact && due !== state.due;
  // Custom items can leave the organizer / location empty: they only show under "All".
  const groups = [allLabel, ...[...new Set(rows.map((r) => r.group).filter(Boolean))].sort()];
  // "Upcoming": hide what has passed (an event counts until its last day), then apply the date window.
  const upcoming = rows.filter((r) => daysFromToday(r.end ?? r.date) >= 0);
  const shown = upcoming.filter((r) => group === allLabel || r.group === group).filter((r) => daysFromToday(r.date) <= DUE_DAYS[due]);
  const count = (group !== allLabel ? 1 : 0) + (dateOn ? 1 : 0);
  const clear = () => {
    setGroup(allLabel);
    if (compact) setDue(state.due);
  };

  return (
    <section className="card opp-list-card">
      <div className="card-header">
        <h2 className="t-h3 c-1">{title}</h2>
        <div className="card-actions">
          {!compact && <DateFilter value={due} options={DUE_WINDOWS} onChange={setDue} />}
          <Popover
            menuClassName="menu menu--filter filter-menu"
            menuStyle={{ width: compact ? 440 : 240 }}
            trigger={({ open, toggle }) => <FilterButton open={open} onClick={toggle} count={count} />}
          >
            {() => (
              <>
                <div className="menu-columns">
                  <div className="menu-column">
                    <p className="t-banner menu-heading">{groupLabel}</p>
                    {groups.map((o) => (
                      <MenuOption key={o} label={o} selected={group === o} onSelect={() => setGroup(o)} />
                    ))}
                  </div>
                  {compact && <DateColumn value={due} options={DUE_WINDOWS} onChange={setDue} />}
                </div>
                <div className="menu-footer">
                  <button type="button" className="t-btn c-accent" onClick={clear}>
                    Clear all
                  </button>
                  <p className="t-body-2 c-3">{count === 0 ? 'Showing everything' : `${count} selected`}</p>
                </div>
              </>
            )}
          </Popover>
          <button type="button" className="btn btn--primary t-btn" onClick={onFind}>
            {'Add + '}
          </button>
        </div>
      </div>

      <FilterChips
        chips={[
          ...(group !== allLabel ? [{ label: group, onRemove: () => setGroup(allLabel) }] : []),
          ...(dateOn ? [{ label: due, onRemove: () => setDue(state.due) }] : []),
        ]}
        onClear={clear}
      />

      {shown.length === 0 ? (
        <div className="empty-state opp-list-empty">
          <div className="empty-state__icon">
            <Icon name={upcoming.length ? 'search-16' : 'empty-calendar-24'} size={24} />
          </div>
          <p className="t-h4 c-1">{upcoming.length ? 'Nothing matches this filter' : emptyTitle}</p>
          <p className="t-body-2 c-2">
            {upcoming.length ? (group !== allLabel ? 'Try another option or clear the filter.' : `Nothing in the ${due.toLowerCase()}.`) : emptyLine}
          </p>
          {upcoming.length && group !== allLabel ? (
            <button type="button" className="btn btn--link t-btn" onClick={clear}>
              Clear filter
              <Icon name="arrow-right-18" size={18} tint />
            </button>
          ) : (
            <button type="button" className="btn btn--link t-btn" onClick={onFind}>
              {findLabel}
              <Icon name="arrow-right-18" size={18} tint />
            </button>
          )}
        </div>
      ) : (
        <div className="opp-list">
          {shown.map((r) => {
            const days = daysFromToday(r.date);
            const soon = days <= 7;
            return (
              <button type="button" key={r.id} className="milestone-row opp-row" onClick={() => onOpen(r.id)}>
                <div className={`date-tile ${soon ? 'date-tile--soon' : ''}`}>
                  <span className="t-overview-header">{monthTag(r.date)}</span>
                  <span className="t-h4">{dayOfMonth(r.date)}</span>
                </div>
                <div className="milestone-row__body">
                  <p className="t-body c-1 opp-row__title">{r.title}</p>
                  <p className="t-body-2 c-2">{r.sub}</p>
                </div>
                <p className={`t-body-2 nowrap ${soon ? 'c-warning' : 'c-1'}`}>{days === 0 ? 'Today' : days < 0 ? 'Now' : `in ${days}d`}</p>
                <Icon name="chev-right" size={20} tint className="row-chev" />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function FundsSection({ onOpen, onFind }: { onOpen: (o: Opp) => void; onFind: () => void }) {
  const { state } = useStore();
  const rows = state.funds
    .filter((f) => f.listed)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .map((f) => ({ id: f.id, date: f.deadline, title: f.title, sub: joinMeta(orgName(f.org), f.amount.replace(/ per project$/, '').replace(/ for B\.C\. studios$/, '')), group: orgName(f.org) }));
  return (
    <OppListCard
      title="Funds"
      rows={rows}
      groupLabel="ORGANIZER"
      allLabel="All organizers"
      emptyTitle="No funds yet"
      emptyLine="Find funds you can apply to."
      findLabel="Find funds"
      onOpen={(id) => onOpen({ kind: 'fund', id })}
      onFind={onFind}
    />
  );
}

export function EventsSection({ onOpen, onFind }: { onOpen: (o: Opp) => void; onFind: () => void }) {
  const { state } = useStore();
  const rows = state.events
    .filter((e) => e.listed)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((e) => ({ id: e.id, date: e.start, end: e.end, title: e.name, sub: joinMeta(e.where, e.line1), group: e.where }));
  return (
    <OppListCard
      title="Events"
      rows={rows}
      groupLabel="LOCATION"
      allLabel="All locations"
      emptyTitle="No events yet"
      emptyLine="Find events to show your game at."
      findLabel="Find events"
      onOpen={(id) => onOpen({ kind: 'event', id })}
      onFind={onFind}
    />
  );
}

/* ---------------- Details dialog ---------------- */

/** Rows with nothing to show (optional custom details) are left out. */
function DetailRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="details-row">
      <Icon name={icon} size={18} />
      <p className="details-row__label">{label}</p>
      <p className="details-row__value">{value}</p>
    </div>
  );
}

/**
 * Figma v5 Event/Fund details. The v5 "Schedule" button is "View more events / funds":
 * it closes these details and opens the event or fund searcher (`onViewMore`).
 */
export function OppDetailsDialog({
  opp,
  onClose,
  onViewMore,
}: {
  opp: Opp;
  onClose: () => void;
  onViewMore?: (kind: Opp['kind']) => void;
}) {
  const { state, setFund, setEvent, deleteEvent, deleteFund } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [editing, setEditing] = useState(false);
  const fund: Fund | undefined = opp.kind === 'fund' ? state.funds.find((f) => f.id === opp.id) : undefined;
  const event: EventItem | undefined = opp.kind === 'event' ? state.events.find((e) => e.id === opp.id) : undefined;
  if (!fund && !event) return null;

  const date = fund ? fund.deadline : event!.start;
  const listed = fund ? fund.listed : event!.listed;
  const custom = fund ? !!fund.custom : !!event!.custom;
  const about = fund ? fund.about : event!.about;
  const u = urgency(date);

  return (
    // While the edit form is open on top, Esc / outside click should only close the form.
    <Dialog onClose={editing ? () => {} : onClose} className="details">
      <div className="details-head">
        <span className={`details-badge details-badge--${u}`}>{fund ? dueLabel(date, 'Due') : dueLabel(date, 'Starts')}</span>
        <span style={{ flex: 1 }} />
        <CloseButton onClick={onClose} />
      </div>

      <div className="details-title-row">
        <div className="details-date">
          <span className="details-date__m">{monthTag(date)}</span>
          <span className="details-date__d">{dayOfMonth(date)}</span>
        </div>
        <div>
          <p className="details-eyebrow">{fund ? joinMeta(orgName(fund.org), custom ? 'Custom fund' : 'Fund') : joinMeta(custom ? 'Custom event' : 'Event', event!.where)}</p>
          <p className="details-title">{fund ? fund.title : event!.name}</p>
        </div>
      </div>

      <div className="details-divider" />

      {about && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p className="details-section-label">ABOUT</p>
          <p className="details-about">{about}</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p className="details-section-label">DETAILS</p>
        <div className="details-table">
          {fund ? (
            <>
              <DetailRow icon="d-money" label="Funding" value={fund.amount} />
              <DetailRow icon="d-cal" label="Deadline" value={mediumDate(fund.deadline)} />
              <DetailRow icon="d-people" label="Who it’s for" value={fund.who} />
              <DetailRow icon="d-org" label="Organizer" value={orgName(fund.org)} />
            </>
          ) : (
            <>
              <DetailRow icon="d-cal" label="Dates" value={dateRange(event!.start, event!.end)} />
              <DetailRow icon="d-pin" label="Location" value={event!.where} />
              <DetailRow icon="d-tag" label="Type" value={event!.line1} />
              <DetailRow icon="d-people" label="Audience" value={event!.audience} />
            </>
          )}
        </div>
      </div>

      <div className="details-foot">
        <div className="details-foot__left">
        {listed ? (
          <button type="button" className="btn btn--remove t-btn" onClick={() => setConfirm(true)}>
            Remove
            <Icon name="trash-14" size={16} tint />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--primary t-btn"
            onClick={() =>
              fund ? setFund(fund.id, { listed: true, saved: true }, 'Fund added') : setEvent(event!.id, { listed: true, saved: true }, 'Event added')
            }
          >
            Add to calendar
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M9 1V3H15V1H17V3H21C21.5523 3 22 3.44772 22 4V20C22 20.5523 21.5523 21 21 21H3C2.44772 21 2 20.5523 2 20V4C2 3.44772 2.44772 3 3 3H7V1H9ZM20 11H4V19H20V11ZM7 5H4V9H20V5H17V7H15V5H9V7H7V5Z" />
            </svg>
          </button>
        )}
        {custom && (
          <button type="button" className="btn btn--outline t-btn" onClick={() => setEditing(true)}>
            Edit
            <Icon name="edit-14" size={14} />
          </button>
        )}
        </div>
        {onViewMore && (
          <button
            type="button"
            // One primary action per footer: next to "Add to calendar", View more is secondary.
            className={`btn ${listed ? 'btn--primary' : 'btn--outline'} t-btn`}
            onClick={() => {
              onClose();
              onViewMore(opp.kind);
            }}
          >
            {fund ? 'View more funds' : 'View more events'}
          </button>
        )}
      </div>

      {confirm && (
        <StackedConfirm
          tone="danger"
          title={fund ? 'Remove this fund?' : 'Remove this event?'}
          body={
            custom
              ? `You made this ${fund ? 'fund' : 'event'}, so it will be deleted and won’t show in Find anymore.`
              : fund
                ? 'This will be removed from Funds and the Planner calendar.'
                : 'This will be removed from Events and the Planner calendar.'
          }
          cancelLabel="Cancel"
          confirmLabel={fund ? 'Delete fund' : 'Delete event'}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            if (fund) {
              if (custom) deleteFund(fund.id);
              else setFund(fund.id, { listed: false, saved: false }, 'Fund removed');
            } else if (custom) deleteEvent(event!.id);
            else setEvent(event!.id, { listed: false, saved: false }, 'Event removed');
            onClose();
          }}
        />
      )}
      {editing && (
        <CustomOppDialog
          event={event}
          fund={fund}
          onClose={() => setEditing(false)}
          // Changed between event and fund: these details no longer point at it.
          onSaved={(saved) => saved.kind !== opp.kind && onClose()}
        />
      )}
    </Dialog>
  );
}

/* ---------------- Find events & funds ---------------- */

const FIND_TYPES = [
  { kind: 'all', label: 'All' },
  { kind: 'event', label: 'Events' },
  { kind: 'fund', label: 'Funds' },
] as const;
type FindKind = (typeof FIND_TYPES)[number]['kind'];

const FIND_TITLE: Record<FindKind, string> = { all: 'Find Events & Funds', event: 'Find Events', fund: 'Find Funds' };
const FIND_SUBTITLE: Record<FindKind, string> = {
  all: 'Search events to show your game at and funds you can apply to',
  event: 'Search for more events happening',
  fund: 'Explore more funds for your project',
};
const FIND_NOUN: Record<FindKind, string> = { all: 'events or funds', event: 'events', fund: 'funds' };
const CUSTOM_LABEL: Record<FindKind, string> = { all: 'Custom event or fund +', event: 'Custom event +', fund: 'Custom fund +' };

/**
 * One searcher for events and funds, with an All / Events / Funds switch and a date filter.
 * `kind` picks the starting type (Home opens it on All). `date`: opened from a calendar day, so it lists that day.
 */
export function FindDialog({
  kind = 'all',
  date,
  onClose,
}: {
  kind?: FindKind;
  date?: string;
  onClose: () => void;
}) {
  const { state, setFund, setEvent } = useStore();
  const [type, setType] = useState<FindKind>(kind);
  const [when, setWhen] = useState<DueWindow>('All time');
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState<Opp | null>(null);
  const [custom, setCustom] = useState(false);
  // "ADDED" starts collapsed so suggestions and results come first.
  const [addedOpen, setAddedOpen] = useState(false);
  const query = q.trim().toLowerCase();

  type Row = Opp & { title: string; meta: string; date: string; end?: string; added: boolean; recommended: boolean; text: string };
  const events: Row[] = state.events.map((e) => ({
    kind: 'event',
    id: e.id,
    title: e.name,
    meta: joinMeta(type === 'all' && 'Event', e.where, dateRange(e.start, e.end)),
    date: e.start,
    end: e.end,
    added: e.listed,
    recommended: !!e.recommended,
    text: `${e.name} ${e.where} ${e.line1} ${e.audience} ${e.about} event${e.custom ? ' custom' : ''}`,
  }));
  const funds: Row[] = state.funds.map((f) => ({
    kind: 'fund',
    id: f.id,
    title: f.title,
    meta: joinMeta(type === 'all' && 'Fund', orgName(f.org), `Deadline ${mediumDate(f.deadline)}`),
    date: f.deadline,
    added: f.listed,
    recommended: false,
    text: `${f.title} ${f.name} ${f.org} ${f.who} ${f.amount} ${f.about} fund${f.custom ? ' custom' : ''}`,
  }));
  const all = [...(type === 'fund' ? [] : events), ...(type === 'event' ? [] : funds)]
    .filter((r) => when === 'All time' || (daysFromToday(r.end ?? r.date) >= 0 && daysFromToday(r.date) <= DUE_DAYS[when]))
    .sort((a, b) => a.date.localeCompare(b.date));

  const added = all.filter((r) => r.added);
  // Suggestions: upcoming items not added yet, recommended ones first, nearest date first.
  const suggested = all
    .filter((r) => !r.added && daysFromToday(r.date) >= 0)
    .sort((a, b) => Number(b.recommended) - Number(a.recommended) || a.date.localeCompare(b.date))
    .slice(0, type === 'all' ? 6 : 4);
  // From a calendar day: what's on that day (events cover start..end).
  const onDay = date ? all.filter((r) => (r.end ? r.date <= date && date <= r.end : r.date === date)) : [];
  // Opened from a day, search only looks within that day.
  const results = query ? (date ? onDay : all).filter((r) => r.text.toLowerCase().includes(query)) : [];
  const dayLabel = date ? longDate(date).replace(/, \d{4}$/, '') : '';
  const noun = FIND_NOUN[type];

  /** Collapsible "ADDED (N)" list, collapsed by default. */
  const addedSection = () => (
    <>
      <button type="button" className="find-section find-section--toggle" aria-expanded={addedOpen} onClick={() => setAddedOpen((o) => !o)}>
        {`ADDED (${added.length})`}
        <Icon name="chevron-down" size={16} tint className={addedOpen ? 'rotate-180' : ''} />
      </button>
      {addedOpen && added.map(row)}
      {addedOpen && added.length === 0 && (
        <p className="t-body-2 c-3 find-none">
          No {noun} added yet{!date && when !== 'All time' ? ` in the ${when.toLowerCase()}` : ''}.
        </p>
      )}
    </>
  );

  const add = (r: Row) =>
    r.kind === 'fund' ? setFund(r.id, { listed: true, saved: true }, 'Fund added') : setEvent(r.id, { listed: true, saved: true }, 'Event added');

  const row = (r: Row) => (
    <div
      key={r.kind + r.id}
      className="find-result"
      role="button"
      tabIndex={0}
      onClick={() => setDetail({ kind: r.kind, id: r.id } as Opp)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setDetail({ kind: r.kind, id: r.id } as Opp);
        }
      }}
    >
      <span className="legend-dot find-result__dot" style={{ background: r.kind === 'event' ? '#fb8200' : '#1e8e5a' }} aria-hidden />
      <div className="find-result__text">
        <p className="t-btn c-1">{r.title}</p>
        <p className="t-body-2 c-2">{r.meta}</p>
      </div>
      {r.added ? (
        <span className="t-btn c-3 find-result__added">Added</span>
      ) : (
        <button
          type="button"
          className="btn btn--outline t-btn"
          onClick={(e) => {
            e.stopPropagation();
            add(r);
          }}
        >
          {'Add +'}
        </button>
      )}
      <Icon name="chev-right" size={20} tint className="row-chev" />
    </div>
  );

  return (
    <Dialog
      title={FIND_TITLE[type]}
      subtitle={date ? `On ${longDate(date)}` : FIND_SUBTITLE[type]}
      // While details or the custom form are open on top, Esc / outside click should only close those.
      onClose={detail || custom ? () => {} : onClose}
    >
      <div className="field">
        <FieldLabel>Search</FieldLabel>
        <TextField label="Search events and funds" value={q} onChange={setQ} placeholder="Search name, organization, city" />
      </div>
      <div className="find-filters">
        <div className="segmented" role="radiogroup" aria-label="Show">
          {FIND_TYPES.map((t) => (
            <button
              type="button"
              key={t.kind}
              role="radio"
              aria-checked={type === t.kind}
              className={`segmented__item t-btn ${type === t.kind ? 'is-active' : ''}`}
              onClick={() => setType(t.kind)}
            >
              {t.label}
            </button>
          ))}
        </div>
        {!date && <DateFilter value={when} options={DUE_WINDOWS} onChange={setWhen} />}
      </div>
      <div className="find-results">
        {query ? null : date ? (
          onDay.length > 0 ? (
            <>
              <p className="find-section">ON {dayLabel.toUpperCase()}</p>
              {onDay.map(row)}
            </>
          ) : (
            <>
              {addedSection()}
              <p className="t-body-2 c-3 find-none find-none--day">No more {noun} on this day.</p>
            </>
          )
        ) : null}
        {query ? (
          <>
            <p className="find-section">RESULTS</p>
            {results.map(row)}
            {results.length === 0 &&
              (date ? (
                <p className="t-body-2 c-3 find-none">No more {noun} on this day.</p>
              ) : (
                <p className="t-body-2 c-3 find-none">Nothing matches “{q.trim()}”.</p>
              ))}
          </>
        ) : date ? null : (
          <>
            {addedSection()}
            {suggested.length > 0 && (
              <>
                <p className="find-section">SUGGESTED</p>
                {suggested.map(row)}
              </>
            )}
          </>
        )}
      </div>
      <div className="dialog-actions">
        <button type="button" className="btn btn--outline t-btn" onClick={() => setCustom(true)}>
          {CUSTOM_LABEL[type]}
        </button>
        <button type="button" className="btn btn--save t-btn" onClick={onClose}>
          Done
        </button>
      </div>

      {custom && (
        <CustomOppDialog
          // Prefilled from the filter: Events → Event, Funds → Fund, All → empty.
          kind={type === 'all' ? '' : type}
          date={date}
          onClose={() => setCustom(false)}
          // Show the new item straight away in the list it went to.
          onSaved={(saved) => {
            setQ('');
            setAddedOpen(true);
            if (type !== 'all' && type !== saved.kind) setType(saved.kind);
          }}
        />
      )}

      {detail && (
        <OppDetailsDialog
          opp={detail}
          onClose={() => setDetail(null)}
          // Already in the searcher: go back to it, showing that type.
          onViewMore={(k) => {
            setDetail(null);
            setType(k);
          }}
        />
      )}
    </Dialog>
  );
}
