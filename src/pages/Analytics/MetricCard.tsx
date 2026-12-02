import { useState } from 'react';
import { Icon } from '../../lib/icons';
import type { MetricCardData, Section } from './analyticsData';

/** Figma metric card: swatch + label, rate top-right, big number, "+N last 7d" and "LU: 4h" footer. */
export function MetricCard({ m, filtered }: { m: MetricCardData; filtered?: boolean }) {
  return (
    <div className={`kpi-card m-card ${filtered ? 'is-filtered' : ''}`}>
      <div className="m-card__top">
        <span className="m-card__label">
          <span className="sq" style={{ background: m.color }} />
          <span className="t-body-2 c-2 m-card__name">
            {m.label}
            {filtered ? ' (Filtered)' : ''}
          </span>
        </span>
        {/* `tone` colours the pill by sign; otherwise a green pill when positive, grey text if not. Filtered: grey text. */}
        <span
          className={`t-body-2 nowrap ${
            filtered
              ? 'c-2'
              : m.tone && m.textOnly
                ? `m-card__rate-text--${m.tone}`
                : m.tone
                  ? `pill pill--${m.tone} m-card__rate`
                  : m.positive
                    ? 'pill pill--positive m-card__rate'
                    : 'c-2'
          }`}
        >
          {m.rate}
        </span>
      </div>
      <span className="t-card-number c-1 kpi-card__number">{m.value}</span>
      <div className="m-card__foot t-body-2 c-2">
        <span className="nowrap">{m.change}</span>
        <span className="nowrap">LU: {m.lu}</span>
      </div>
    </div>
  );
}

/**
 * Empty Key Metrics slot: metric-card size with the Overview placeholder look (outline + centred "+").
 * Clicking it opens the Overview panel, where goals are set.
 */
export function MetricPlaceholder({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="m-card--add" aria-label="Add a key metric" title="Add a goal in Overview" onClick={onClick}>
      +
    </button>
  );
}

/** Blank outlined box that fills out the last row of a 4-column grid (Figma). */
function EmptyCard() {
  return <div className="m-card m-card--empty" aria-hidden />;
}

/**
 * Cards in rows of 4, padded with blank boxes so the last row is complete. A card is greyed out
 * when the whole section is `filtered` or `isCardFiltered` says the filters hide that card.
 */
export function MetricGrid({
  cards,
  filtered,
  isCardFiltered,
}: {
  cards: MetricCardData[];
  filtered?: boolean;
  isCardFiltered?: (m: MetricCardData) => boolean;
}) {
  const pad = (4 - (cards.length % 4)) % 4;
  return (
    <div className="m-grid m-grid--4">
      {cards.map((m, i) => (
        <MetricCard key={`${m.label}-${i}`} m={m} filtered={filtered || isCardFiltered?.(m)} />
      ))}
      {Array.from({ length: pad }, (_, i) => (
        <EmptyCard key={`pad-${i}`} />
      ))}
    </div>
  );
}

/**
 * A card with a title and a stack of collapsible rows (Figma "Conversion Points" / "Touchpoints").
 * Each row's header shows a swatch, the title and its total; opening it shows its cards.
 */
export function CollapsibleGroup({
  title,
  sections,
  isFiltered,
  isCardFiltered,
  note,
}: {
  title: string;
  sections: Section[];
  isFiltered: (s: Section) => boolean;
  /** Greys out single cards the filters hide (e.g. "TikTok → Wishlist" with TikTok off). */
  isCardFiltered?: (m: MetricCardData) => boolean;
  note?: string;
}) {
  const [open, setOpen] = useState<string[]>([]);
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  return (
    <section className="card an-group">
      <h2 className="t-h4 c-1">{title}</h2>
      {sections.map((s) => {
        const isOpen = open.includes(s.id);
        return (
          <div key={s.id} className={`an-row ${isOpen ? 'is-open' : ''}`}>
            <button type="button" className="an-section__head" aria-expanded={isOpen} onClick={() => toggle(s.id)}>
              <span className="an-title an-title--row">
                <span className="sq" style={{ background: s.color }} />
                <span className="t-sub5 c-1">{s.title}</span>
                <span className="t-body-2 c-2">{s.total}</span>
              </span>
              <Icon name="chevron-down" size={18} tint className={`an-arrow ${isOpen ? 'is-open' : ''}`} />
            </button>
            {isOpen && (
              <>
                <MetricGrid cards={s.cards} filtered={isFiltered(s)} isCardFiltered={isCardFiltered} />
                {note && <p className="t-sub2 c-3">{note}</p>}
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
