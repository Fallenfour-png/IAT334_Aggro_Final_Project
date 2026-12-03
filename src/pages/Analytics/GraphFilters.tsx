import { Icon } from '../../lib/icons';
import type { FilterChip, FilterId } from './analyticsData';

/**
 * "Filter / Legend" section at the bottom of the Insights card: the page's filters. The header
 * row toggles the chips open / closed (closed by default) and holds the reset button, whose red dot
 * shows while any filter is on, even when closed. Every chip is both a legend entry and a toggle:
 * clicking it hides / shows that series on the graph and greys out the cards it affects.
 * `groups` holds only the chips that exist yet (see `filterGroups` in analyticsData.ts).
 */
export function GraphFilters({
  groups,
  hidden,
  onToggle,
  onReset,
  open,
  onToggleOpen,
}: {
  groups: FilterChip[][];
  hidden: FilterId[];
  onToggle: (id: FilterId) => void;
  onReset: () => void;
  open: boolean;
  onToggleOpen: () => void;
}) {
  return (
    <div className={`gf ${open ? 'is-open' : ''}`}>
      <div className="gf__head">
        <button type="button" className="gf__toggle" aria-expanded={open} onClick={onToggleOpen}>
          {/* Same size and colour as the date range in the Insights row above. */}
          <span className="t-body c-2">Filter / Legend</span>
        </button>
        <div className="gf__actions">
          <button type="button" className="gf__chevron" aria-expanded={open} aria-label={open ? 'Hide filters' : 'Show filters'} onClick={onToggleOpen}>
            <Icon name="chevron-down" size={16} tint className={`an-arrow ${open ? 'is-open' : ''}`} />
          </button>
          <button
            type="button"
            className="gf__reset"
            aria-label={hidden.length ? 'Show all (filters active)' : 'Show all'}
            title={hidden.length ? 'Show all (filters active)' : 'Show all'}
            disabled={hidden.length === 0}
            onClick={onReset}
          >
            {/* Placeholder icon until the Figma reset icon is exported. */}
            <Icon name="funnel" size={14} tint />
            {/* Red dot on the top-right corner while any filter is active. */}
            {hidden.length > 0 && <span className="gf__dot" aria-hidden />}
          </button>
        </div>
      </div>
      {open &&
        groups.map((group, i) => (
          <div key={i} className="gf__row">
            {group.map((f) => {
              const on = !hidden.includes(f.id);
              return (
                <button type="button" key={f.id} className={`gf__chip ${on ? '' : 'is-off'}`} aria-pressed={on} onClick={() => onToggle(f.id)}>
                  <span className="sq" style={{ background: f.color }} />
                  <span className="t-btn">{f.label}</span>
                </button>
              );
            })}
          </div>
        ))}
    </div>
  );
}
