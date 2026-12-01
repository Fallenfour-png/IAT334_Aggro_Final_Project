import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { addDays, monthCells, MONTHS_LONG, parseDate, TODAY } from '../../lib/dates';
import { Icon } from '../../lib/icons';
import { useClickOutside } from '../../lib/useClickOutside';
import { useScrollLock } from '../../lib/useScrollLock';
import { MenuOption } from './Menu';

export function Dialog({
  title,
  subtitle,
  onClose,
  children,
  width = 600,
  className = '',
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  className?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // The page stays put behind the overlay, and its scrollbar stays visible so nothing shifts.
  useScrollLock();

  return createPortal(
    <div
      className="scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`dialog ${className}`} style={{ width }} role="dialog" aria-modal="true">
        {title !== undefined && (
          <div className="dialog-header">
            <div className="dialog-title">
              <p className="t-h3">{title}</p>
              {subtitle && <p className="t-body-2 dialog-subtitle">{subtitle}</p>}
            </div>
            <CloseButton onClick={onClose} />
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="close-btn" onClick={onClick} aria-label="Close">
      <Icon name="close-16" size={16} tint />
    </button>
  );
}

/** Confirm stacked on top of a dialog (Figma "Confirm dialog (stacked)"). */
export function StackedConfirm({
  tone,
  title,
  body,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  tone: 'danger' | 'warning';
  title: string;
  body: ReactNode;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();
  const bodyId = useId();
  return (
    <div
      className="confirm-scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="confirm" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId}>
        <div className={`confirm-icon confirm-icon--${tone}`}>
          <Icon name={tone === 'danger' ? 'trash-22' : 'warning-22'} size={22} />
        </div>
        <p id={titleId} className="t-h4 c-1">{title}</p>
        <p id={bodyId} className="t-body-2 c-2">{body}</p>
        <div className="confirm-actions">
          <button type="button" className="btn btn--cancel t-btn" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className="btn btn--danger t-btn" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Required fields get a red asterisk; every other field is optional without a tag. */
export function FieldLabel({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <p className="t-body field-label">
      {children}
      {required && (
        <>
          {' '}
          <span className="req">*</span>
        </>
      )}
    </p>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} className="t-body-2 field-error" role="alert">{message}</p> : null;
}

export function focusFirstInvalid(root: HTMLElement | null) {
  requestAnimationFrame(() => root?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}

interface FieldFeedback {
  label?: string;
  error?: boolean | string;
}

export function TextField({
  value,
  onChange,
  placeholder,
  error,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
} & FieldFeedback) {
  const errorId = useId();
  return (
    <>
      <label className={`input t-body ${error ? 'is-error' : ''}`}>
        <input className="t-body" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-label={label} aria-invalid={!!error || undefined} aria-describedby={typeof error === 'string' ? errorId : undefined} />
      </label>
      <FieldError id={errorId} message={typeof error === 'string' ? error : undefined} />
    </>
  );
}

export function NumberField({
  value,
  onChange,
  placeholder,
  suffix,
  error,
  readOnly,
  label,
}: {
  value: number | '';
  onChange?: (v: number | '') => void;
  placeholder?: string;
  suffix?: string;
  readOnly?: boolean;
} & FieldFeedback) {
  const errorId = useId();
  const text = value === '' ? '' : value.toLocaleString('en-US');
  return (
    <>
      <label className={`input t-body ${error ? 'is-error' : ''} ${readOnly ? 'input--readonly' : ''}`}>
        <input
          className="t-body"
          inputMode="numeric"
          value={text}
          readOnly={readOnly}
          aria-label={label}
          aria-invalid={!!error || undefined}
          aria-describedby={typeof error === 'string' ? errorId : undefined}
          placeholder={placeholder}
          size={Math.max(1, text.length || (placeholder?.length ?? 1))}
          style={suffix ? { flex: '0 0 auto' } : undefined}
          onChange={(e) => {
            const digits = e.target.value.replace(/[^0-9]/g, '');
            onChange?.(digits === '' ? '' : Number(digits));
          }}
        />
        {suffix && <span className="suffix t-body">{suffix}</span>}
        {suffix && <span style={{ flex: 1 }} />}
      </label>
      <FieldError id={errorId} message={typeof error === 'string' ? error : undefined} />
    </>
  );
}

/** Figma date field (YYYY/MM/DD + calendar icon) that opens the in-app date picker below or above it. */
export function DateField({
  value,
  onChange,
  error,
  label = 'Date',
  optional,
}: { value: string; onChange: (v: string) => void; optional?: boolean } & FieldFeedback) {
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  }, []);
  const closeOutside = useCallback(() => close(false), [close]);
  useClickOutside(ref, open, closeOutside);

  const toggle = () => {
    if (!open) {
      // Open upward when there isn't room for the picker below the field.
      const r = buttonRef.current?.getBoundingClientRect();
      if (r) {
        const below = window.innerHeight - r.bottom;
        setUp(below < PICKER_HEIGHT && r.top > below);
      }
    }
    setOpen((o) => !o);
  };

  return (
    <>
      <div className="popover-anchor date-anchor" ref={ref}>
        <button
          type="button"
          ref={buttonRef}
          className={`input date-input t-body ${open ? 'is-open' : ''} ${error ? 'is-error' : ''}`}
          onClick={toggle}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && !open) {
              e.preventDefault();
              toggle();
            }
          }}
          aria-label={value ? `${label}, ${value.replace(/-/g, '/')}` : label}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={!!error || undefined}
          aria-describedby={typeof error === 'string' ? errorId : undefined}
        >
          <span className={value ? '' : 'c-2'}>{value ? value.replace(/-/g, '/') : 'YYYY/MM/DD'}</span>
          <Icon name="calendar-16" size={16} />
        </button>
        {open && (
          <DatePicker
            value={value}
            label={label}
            up={up}
            optional={optional}
            onPick={(v) => {
              onChange(v);
              close();
            }}
            onClose={() => close()}
          />
        )}
      </div>
      <FieldError id={errorId} message={typeof error === 'string' ? error : undefined} />
    </>
  );
}

const PICKER_HEIGHT = 340;
const PICKER_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const KEY_STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function shiftMonth(iso: string, delta: number): string {
  const d = parseDate(iso);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), last));
  return target.toISOString().slice(0, 10);
}

/**
 * In-app month grid in the Plan calendar's style. Arrow keys move the day, Page Up / Page Down change
 * the month, Enter picks, Escape closes the picker only (not the dialog behind it).
 */
function DatePicker({
  value,
  label,
  up,
  optional,
  onPick,
  onClose,
}: {
  value: string;
  label: string;
  up: boolean;
  optional?: boolean;
  onPick: (v: string) => void;
  onClose: () => void;
}) {
  const [focusDay, setFocusDay] = useState(value || TODAY);
  const [view, setView] = useState(() => {
    const d = parseDate(value || TODAY);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  });
  const gridRef = useRef<HTMLDivElement>(null);
  // Only move DOM focus for keyboard navigation (and on open), not when the month arrows are clicked.
  const moveFocus = useRef(true);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${focusDay}"]`)?.focus();
  }, [focusDay, view]);

  const goTo = (iso: string) => {
    const d = parseDate(iso);
    moveFocus.current = true;
    setFocusDay(iso);
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };
  const shiftView = (delta: number) => {
    const d = new Date(Date.UTC(view.year, view.month + delta, 1));
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    const inGrid = (e.target as HTMLElement).dataset.iso !== undefined;
    if (!inGrid) return;
    if (e.key in KEY_STEP) {
      e.preventDefault();
      goTo(addDays(focusDay, KEY_STEP[e.key]));
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      goTo(shiftMonth(focusDay, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1)));
    }
  };

  return (
    <div className={`date-pop ${up ? 'date-pop--up' : ''}`} role="dialog" aria-label={`Choose ${label.toLowerCase()}`} onKeyDown={onKeyDown}>
      <div className="date-pop__head">
        <p className="date-pop__title" aria-live="polite">
          {MONTHS_LONG[view.month]} {view.year}
        </p>
        <div className="date-pop__nav">
          <button type="button" aria-label="Previous month" onClick={() => shiftView(-1)}>
            <Icon name="chevron-right" size={16} className="flip-x" tint />
          </button>
          <button type="button" aria-label="Next month" onClick={() => shiftView(1)}>
            <Icon name="chevron-right" size={16} tint />
          </button>
        </div>
      </div>
      <div className="date-pop__weekdays" aria-hidden>
        {PICKER_WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="date-pop__grid" ref={gridRef} role="grid">
        {monthCells(view.year, view.month).map(({ iso, inMonth }) => {
          const cls = [
            'date-pop__day',
            inMonth ? '' : 'is-other',
            iso === TODAY ? 'is-today' : '',
            iso === value ? 'is-selected' : '',
          ].join(' ');
          return (
            <button
              type="button"
              key={iso}
              data-iso={iso}
              className={cls}
              tabIndex={iso === focusDay ? 0 : -1}
              aria-pressed={iso === value}
              aria-current={iso === TODAY ? 'date' : undefined}
              aria-label={longDayLabel(iso)}
              onClick={() => onPick(iso)}
            >
              {parseDate(iso).getUTCDate()}
            </button>
          );
        })}
      </div>
      <div className="date-pop__foot">
        {optional ? (
          <button type="button" className="t-btn c-2 date-pop__link" onClick={() => onPick('')}>
            Clear
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="t-btn c-accent date-pop__link" onClick={() => onPick(TODAY)}>
          Today
        </button>
      </div>
    </div>
  );
}

/** "Wednesday, August 12, 2026" for screen readers. */
function longDayLabel(iso: string): string {
  const d = parseDate(iso);
  const wd = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getUTCDay()];
  return `${wd}, ${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** Figma dropdown field: value + literal "v" chevron, opens an option list. */
export function SelectField<T extends string>({
  value,
  options,
  onChange,
  placeholder,
  renderValue,
  label,
  error,
  onClear,
}: {
  value: T | '';
  options: readonly T[];
  onChange: (v: T) => void;
  placeholder?: string;
  renderValue?: (v: T) => ReactNode;
  /** Optional field: adds a "None" choice that clears it. */
  onClear?: () => void;
} & FieldFeedback) {
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, open, () => setOpen(false));
  return (
    <>
      <div className="popover-anchor" ref={ref} style={{ width: '100%' }}>
        <button type="button" className={`input t-body ${open ? 'is-open' : ''} ${error ? 'is-error' : ''}`} onClick={() => setOpen((o) => !o)} aria-label={label} aria-expanded={open} aria-invalid={!!error || undefined} aria-describedby={typeof error === 'string' ? errorId : undefined}>
          <span className={`nowrap ${value ? '' : 'c-2'}`}>{value ? (renderValue ? renderValue(value) : value) : placeholder}</span>
          <Icon name="chevron-down" size={16} />
        </button>
        {open && (
          <div className="select-menu" role="listbox">
            {onClear && (
              <MenuOption
                label="None"
                selected={value === ''}
                onSelect={() => {
                  onClear();
                  setOpen(false);
                }}
              />
            )}
            {options.map((o) => (
              <MenuOption
                key={o}
                label={o}
                selected={o === value}
                onSelect={() => {
                  onChange(o);
                  setOpen(false);
                }}
              />
            ))}
          </div>
        )}
      </div>
      <FieldError id={errorId} message={typeof error === 'string' ? error : undefined} />
    </>
  );
}
