import { useState } from 'react';
import { DateField, Dialog, FieldLabel } from '../../components/ui/Dialog';
import { daysBetween, TODAY } from '../../lib/dates';

/** A custom timeframe: Start Date through End Date ("2026-10-01" … "2026-10-31"). */
export interface CustomPeriod {
  start: string;
  end: string;
}

/** Shortest and longest custom period, in whole days from Start through End. */
export const MIN_CUSTOM_DAYS = 7;
export const MAX_CUSTOM_DAYS = 365;

/** What's wrong with a picked period, or null when it can be applied (wireframe messages). */
function periodError(start: string, end: string): string | null {
  if (end > TODAY) return 'End date cannot be in the future';
  if (start >= end) return 'Start date must be before end date';
  // Whole calendar days, counting both ends (Nov 1 – Nov 7 = 7 days).
  const days = daysBetween(start, end) + 1;
  if (days < MIN_CUSTOM_DAYS) return `Custom time period must be a minimum of ${MIN_CUSTOM_DAYS} days`;
  if (days > MAX_CUSTOM_DAYS) return `Custom time period cannot exceed ${MAX_CUSTOM_DAYS} days`;
  return null;
}

/**
 * Figma "Custom Time Period" overlay, built from the shared dialog kit like Add Milestone
 * (same Dialog, DateField and FieldLabel). Reset clears both dates; Apply Date is enabled once
 * both are filled and checks the 7–365 day limits, marking both fields red with the message
 * under End Date.
 */
export function CustomRangeDialog({
  initial,
  onApply,
  onClose,
}: {
  initial: CustomPeriod | null;
  onApply: (p: CustomPeriod) => void;
  onClose: () => void;
}) {
  const [start, setStart] = useState(initial?.start ?? '');
  const [end, setEnd] = useState(initial?.end ?? '');
  const [tried, setTried] = useState(false);
  const error = tried && start && end ? periodError(start, end) : null;

  const apply = () => {
    setTried(true);
    if (!periodError(start, end)) onApply({ start, end });
  };

  return (
    <Dialog title="Custom Time Period" onClose={onClose} width={425} className="cr-dialog">
      <div className="field">
        <FieldLabel required>Start Date</FieldLabel>
        <DateField
          label="Start date"
          value={start}
          onChange={(v) => {
            setStart(v);
            setTried(false);
          }}
          error={!!error}
        />
      </div>
      <div className="field">
        <FieldLabel required>End Date</FieldLabel>
        <DateField
          label="End date"
          value={end}
          onChange={(v) => {
            setEnd(v);
            setTried(false);
          }}
          error={error ?? undefined}
        />
      </div>

      <div className="dialog-actions cr-actions">
        <button
          type="button"
          className="btn btn--cancel t-btn"
          onClick={() => {
            setStart('');
            setEnd('');
            setTried(false);
          }}
        >
          Reset
        </button>
        <button type="button" className="btn btn--save t-btn" disabled={!start || !end} onClick={apply}>
          Apply Date
        </button>
      </div>
    </Dialog>
  );
}
