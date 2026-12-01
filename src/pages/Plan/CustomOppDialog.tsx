import { useMemo, useState } from 'react';
import { formatShort, TODAY } from '../../lib/dates';
import { Icon } from '../../lib/icons';
import { useUnsavedChanges } from '../../lib/useUnsavedChanges';
import { newId, useStore } from '../../state/store';
import { EVENT_TYPES, type EventItem, type Fund } from '../../state/types';
import { DateField, Dialog, FieldLabel, SelectField, TextField } from '../../components/ui/Dialog';

type Kind = 'event' | 'fund';

/** "Event or fund" dropdown (same field as Type). */
const KIND_OPTIONS = ['Event', 'Fund'] as const;
const KIND_OF: Record<(typeof KIND_OPTIONS)[number], Kind> = { Event: 'event', Fund: 'fund' };
const LABEL_OF: Record<Kind, (typeof KIND_OPTIONS)[number]> = { event: 'Event', fund: 'Fund' };

/** "Other" reveals a text box (Location, Organizer). */
const OTHER = 'Other';

// Options follow the values used by the built-in events and funds.
const LOCATIONS = ['Online', 'Vancouver', 'Seattle', 'San Francisco', 'Los Angeles', 'Toronto', 'Montreal', OTHER];
const AUDIENCES = ['Players', 'Players & Press', 'Press', 'Developers', 'Developers & Press', 'Developers & Funders', 'Everyone'];
const FUNDING = ['Up to $2,500', 'Up to $5,000', 'Up to $10,000', 'Up to $25,000', 'Up to $50,000', 'Up to $100,000', 'Up to $250,000', 'Over $250,000', 'Varies'];
const ORGANIZERS = ['Canada Media Fund', 'Creative BC', 'DigiBC', 'Indie Fund', OTHER];
const WHO = [
  'Solo and two-person teams',
  'Early stage studios',
  'Early stage studios in B.C.',
  'Mid-level and experienced studios',
  'Canadian studios',
  'Canadian companies',
  'Individuals and collectives',
  'Not-for-profits',
  'Anyone',
];

/** A saved value that isn't one of the options (e.g. older data) stays pickable. */
const withValue = (options: string[], value: string) => (value && !options.includes(value) ? [value, ...options] : options);

/** Location / Organizer: an option, or "Other" plus the typed value. */
function pickOrOther(options: string[], value: string): { pick: string; other: string } {
  if (!value) return { pick: '', other: '' };
  return options.includes(value) ? { pick: value, other: '' } : { pick: OTHER, other: value };
}

/** One draft for both kinds, so switching Event / Fund keeps what was picked. */
interface Draft {
  kind: Kind | '';
  title: string;
  /** Event start date, or the fund's deadline. */
  date: string;
  /** Event end date. */
  end: string;
  where: string;
  whereOther: string;
  type: string;
  audience: string;
  org: string;
  orgOther: string;
  amount: string;
  who: string;
  about: string;
}

const BLANK: Omit<Draft, 'kind' | 'date'> = {
  title: '',
  end: '',
  where: '',
  whereOther: '',
  type: '',
  audience: '',
  org: '',
  orgOther: '',
  amount: '',
  who: '',
  about: '',
};

function draftOf(event?: EventItem, fund?: Fund): Draft | undefined {
  if (event) {
    const where = pickOrOther(LOCATIONS, event.where);
    return {
      ...BLANK,
      kind: 'event',
      title: event.name,
      date: event.start,
      end: event.end ?? '',
      where: where.pick,
      whereOther: where.other,
      type: !event.line1 || (EVENT_TYPES as readonly string[]).includes(event.line1) ? event.line1 : OTHER,
      audience: event.audience,
      about: event.about,
    };
  }
  if (fund) {
    const org = pickOrOther(ORGANIZERS, fund.org === 'DIGIBC' ? 'DigiBC' : fund.org);
    return { ...BLANK, kind: 'fund', title: fund.title, date: fund.deadline, org: org.pick, orgOther: org.other, amount: fund.amount, who: fund.who, about: fund.about };
  }
  return undefined;
}

/** Typed text counts as a change only if it differs once trimmed (a stray space isn't an edit). */
const normalized = (d: Draft) => JSON.stringify(d, (_k, v) => (typeof v === 'string' ? v.trim() : v));

/**
 * "Custom event or fund +" in Find: the user's own event or fund, with every detail the details overlay shows.
 * Title first, then "Event or fund" (prefilled from Find's filter, empty on All), then that kind's fields.
 * Only Title, Event or fund and the date are required: Add stays disabled until they're filled.
 * Pass `event` or `fund` to edit a custom one (changing "Event or fund" moves it).
 */
export function CustomOppDialog({
  kind = '',
  date,
  event,
  fund,
  onClose,
  onSaved,
}: {
  kind?: Kind | '';
  /** Preset date (opened from a calendar day). */
  date?: string;
  event?: EventItem;
  fund?: Fund;
  onClose: () => void;
  onSaved?: (saved: { kind: Kind; id: string }) => void;
}) {
  const { saveCustomEvent, saveCustomFund, switchCustomKind } = useStore();
  const isNew = !event && !fund;
  const initial: Draft = useMemo(() => draftOf(event, fund) ?? { ...BLANK, kind, date: date ?? '' }, [event, fund, kind, date]);
  const [draft, setDraft] = useState<Draft>(initial);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const isEvent = draft.kind === 'event';
  const isFund = draft.kind === 'fund';

  // Closing without a real change never asks to discard.
  const dirty = normalized(draft) !== normalized(initial);
  const { requestLeave, confirmation } = useUnsavedChanges(dirty);
  const requestClose = () => requestLeave(onClose);

  const where = draft.where === OTHER ? draft.whereOther.trim() : draft.where;
  const org = draft.org === OTHER ? draft.orgOther.trim() : draft.org;

  // Shown as soon as a value is wrong (empty required fields just keep Add disabled).
  // A date that was already saved (or preset from the calendar) can stay; a newly picked one can't be in the past.
  const dateError = draft.date !== '' && draft.date < TODAY && draft.date !== initial.date ? 'Date can’t be in the past.' : undefined;
  const endError = isEvent && draft.end && draft.date && draft.end < draft.date ? 'End date can’t be before the start date.' : undefined;
  const complete = draft.title.trim() !== '' && draft.kind !== '' && draft.date !== '';
  const canSave = complete && !dateError && !endError && (isNew || dirty);

  const save = () => {
    if (!canSave || !draft.kind) return;
    const title = draft.title.trim();
    const about = draft.about.trim();
    const from = event ? { kind: 'event' as const, id: event.id } : fund ? { kind: 'fund' as const, id: fund.id } : undefined;
    const switched = from && from.kind !== draft.kind;
    const listed = event?.listed ?? fund?.listed ?? true;
    const saved = event?.saved ?? fund?.saved ?? true;
    if (isEvent) {
      const end = draft.end && draft.end !== draft.date ? draft.end : undefined;
      const next: EventItem = {
        id: event?.id ?? newId('ce'),
        name: title,
        where,
        when: end ? `${formatShort(draft.date)} to ${formatShort(end)}` : formatShort(draft.date),
        start: draft.date,
        end,
        kind: where,
        line1: draft.type,
        audience: draft.audience,
        about,
        saved,
        listed,
        custom: true,
      };
      if (switched) switchCustomKind(from, { kind: 'event', item: next });
      else saveCustomEvent(next, isNew);
      onSaved?.({ kind: 'event', id: next.id });
    } else {
      const next: Fund = {
        id: fund?.id ?? newId('cf'),
        org,
        name: title,
        title,
        deadline: draft.date,
        amount: draft.amount,
        line2: org ? `Fund from ${org}` : 'Custom fund',
        who: draft.who,
        about,
        saved,
        listed,
        custom: true,
      };
      if (switched) switchCustomKind(from, { kind: 'fund', item: next });
      else saveCustomFund(next, isNew);
      onSaved?.({ kind: 'fund', id: next.id });
    }
    onClose();
  };

  const noun = isEvent ? 'Event' : isFund ? 'Fund' : 'Event or Fund';

  return (
    <Dialog
      title={isNew ? `Add Custom ${noun}` : `Edit ${noun}`}
      subtitle={isNew ? `Add ${isEvent ? 'an event' : isFund ? 'a fund' : 'an event or fund'} that isn’t in the search` : `Edit your ${noun.toLowerCase()}`}
      onClose={requestClose}
    >
      <div className="field">
        <FieldLabel required>Title</FieldLabel>
        <TextField
          label="Title"
          value={draft.title}
          onChange={(v) => set('title', v)}
          placeholder={isFund ? 'e.g. Indie Studio Growth Grant' : 'e.g. Vancouver Indie Showcase'}
        />
      </div>

      <div className="field">
        <FieldLabel required>Event or fund</FieldLabel>
        <SelectField
          label="Event or fund"
          value={draft.kind ? LABEL_OF[draft.kind] : ''}
          options={KIND_OPTIONS}
          placeholder="Select event or fund"
          onChange={(v) => set('kind', KIND_OF[v])}
        />
      </div>

      {isEvent && (
        <>
          <div className="field-row">
            <div className="field">
              <FieldLabel required>Start date</FieldLabel>
              <DateField label="Start date" value={draft.date} onChange={(v) => set('date', v)} error={dateError} />
            </div>
            <div className="field">
              <FieldLabel>End date</FieldLabel>
              <DateField label="End date" optional value={draft.end} onChange={(v) => set('end', v)} error={endError} />
            </div>
          </div>
          <div className="field">
            <FieldLabel>Location</FieldLabel>
            <SelectField label="Location" value={draft.where} options={LOCATIONS} placeholder="Select a location" onChange={(v) => set('where', v)} onClear={() => set('where', '')} />
            {draft.where === OTHER && (
              <TextField label="Other location" value={draft.whereOther} onChange={(v) => set('whereOther', v)} placeholder="Enter a city or venue" />
            )}
          </div>
          <div className="field-row">
            <div className="field">
              <FieldLabel>Type</FieldLabel>
              <SelectField label="Event type" value={draft.type} options={EVENT_TYPES} placeholder="Select a type" onChange={(v) => set('type', v)} onClear={() => set('type', '')} />
            </div>
            <div className="field">
              {/* Same label as the event details row. */}
              <FieldLabel>Audience</FieldLabel>
              <SelectField label="Audience" value={draft.audience} options={withValue(AUDIENCES, initial.audience)} placeholder="Select an audience" onChange={(v) => set('audience', v)} onClear={() => set('audience', '')} />
            </div>
          </div>
        </>
      )}

      {isFund && (
        <>
          <div className="field-row">
            <div className="field">
              <FieldLabel required>Deadline</FieldLabel>
              <DateField label="Deadline" value={draft.date} onChange={(v) => set('date', v)} error={dateError} />
            </div>
            <div className="field">
              <FieldLabel>Funding</FieldLabel>
              <SelectField label="Funding" value={draft.amount} options={withValue(FUNDING, initial.amount)} placeholder="Select an amount" onChange={(v) => set('amount', v)} onClear={() => set('amount', '')} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <FieldLabel>Organizer</FieldLabel>
              <SelectField label="Organizer" value={draft.org} options={ORGANIZERS} placeholder="Select an organizer" onChange={(v) => set('org', v)} onClear={() => set('org', '')} />
              {draft.org === OTHER && (
                <TextField label="Other organizer" value={draft.orgOther} onChange={(v) => set('orgOther', v)} placeholder="Enter the organizer" />
              )}
            </div>
            <div className="field">
              <FieldLabel>Who it’s for</FieldLabel>
              <SelectField label="Who it’s for" value={draft.who} options={withValue(WHO, initial.who)} placeholder="Select who it’s for" onChange={(v) => set('who', v)} onClear={() => set('who', '')} />
            </div>
          </div>
        </>
      )}

      {/* Until Event or fund is picked, the date sits here on its own so it can still be filled first. */}
      {!draft.kind && (
        <div className="field">
          <FieldLabel required>Date</FieldLabel>
          <DateField label="Date" value={draft.date} onChange={(v) => set('date', v)} error={dateError} />
        </div>
      )}

      <div className="field">
        <FieldLabel>Description</FieldLabel>
        <label className="input textarea-input t-body">
          <textarea
            className="t-body"
            rows={3}
            value={draft.about}
            onChange={(e) => set('about', e.target.value)}
            aria-label="Description"
            placeholder={isFund ? 'What the fund covers and how to apply' : isEvent ? 'What happens there and why you’re going' : 'What it is and why it matters for your game'}
          />
        </label>
      </div>

      <div className="dialog-actions">
        <button type="button" className="btn btn--cancel t-btn" onClick={requestClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--save t-btn" disabled={!canSave} onClick={save}>
          {isNew ? `Add ${isEvent ? 'event' : isFund ? 'fund' : 'event or fund'} ` : 'Save '}
          <Icon name={canSave ? 'check-14-white' : 'check-14-muted'} size={14} />
        </button>
      </div>
      {confirmation}
    </Dialog>
  );
}
