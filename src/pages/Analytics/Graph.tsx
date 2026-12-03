import { useState } from 'react';
import { formatAgo } from '../../lib/dates';
import { joinMeta, metaParts } from '../../lib/meta';
import { Icon } from '../../lib/icons';
import type { Touchpoint } from '../../state/types';
import {
  MAX_SQUARES,
  SERIES,
  squareUnit,
  TP_THUMB,
  TRAFFIC_SCALE,
  TRAFFIC_SWATCH,
  type Bucket,
  type GraphView,
} from './analyticsData';

/**
 * Positions use the page's scaled units from analytics.css: a square is --an-sq tall with an
 * --an-gap gap (16 + 3 design px), so square n's top edge sits at n × --an-step − one gap.
 */
const squareTop = (n: number) => (n > 0 ? `calc(${n} * var(--an-step) - var(--an-gap))` : '0px');
/** Bottom offset that centres the 10-design-px scrubber dot on square n (1-based). */
const dotBottom = (n: number) => (n > 0 ? `calc(${n - 1} * var(--an-step) + 3 * var(--u))` : 'calc(-5 * var(--u))');
const Y_TICKS = [16, 12, 8, 4, 0];

/** Figma "Touchpoint" (Right/Left Active): the dark square's card, clicking opens the touchpoint overlay. */
function TouchpointCard({ tps, left, onOpen }: { tps: Touchpoint[]; left: boolean; onOpen: (t: Touchpoint) => void }) {
  return (
    <div className={`tp-card ${left ? 'tp-card--left' : ''}`} role="tooltip">
      {tps.map((t) => (
        <button type="button" key={t.id} className="tp-card__row" onClick={() => onOpen(t)}>
          <span className="tp-card__icon">
            <Icon name={TP_THUMB[t.thumb]} size={20} />
          </span>
          <span className="tp-card__text">
            <span className="t-overview-header c-2 pre ov-ellipsis">{joinMeta(t.kind.toUpperCase(), t.platform.toUpperCase())}</span>
            <span className="t-btn c-1 ov-ellipsis">{t.title}</span>
            <span className="t-sub2 c-2 ov-ellipsis">{joinMeta(...metaParts(t.stats).slice(0, 2))}</span>
          </span>
          <span className="t-sub2 c-2 nowrap">{formatAgo(t.date, t.hoursAgo)}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Stacked-square chart. Each Bucket is one column; squares stack bottom → top:
 * touchpoint (dark), wishlists (blue), Discord members (purple), traffic (grey).
 * `view` comes from the filter legend and decides which squares are drawn.
 */
export function Graph({
  data,
  view,
  empty,
  onOpenTouchpoint,
}: {
  data: Bucket[];
  view: GraphView;
  empty: boolean;
  onOpenTouchpoint: (t: Touchpoint) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  /** Hovered dark touchpoint square ("column:touchpointId"): shows that touchpoint's card and ring. */
  const [tpHover, setTpHover] = useState<string | null>(null);
  // The scale comes from the unfiltered data so the axis stays put while toggling filters.
  const unit = squareUnit(data);
  // Many columns (60 days) get a tighter gap so the squares keep some width.
  const cols = { gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`, columnGap: `calc(${data.length > 40 ? 2 : 4} * var(--u))` };

  return (
    <div className="graph">
      <div className="graph__y">
        {Y_TICKS.map((n) => (
          <span key={n} className="t-sub2 c-2" style={{ bottom: squareTop(n) }}>
            {(n * unit).toLocaleString('en-US')}
          </span>
        ))}
      </div>
      <div className="graph__plot" onMouseLeave={() => setHover(null)}>
        <div className="graph__area">
          {Y_TICKS.map((n) => (
            <i key={n} className="graph__line" style={{ bottom: squareTop(n) }} />
          ))}
          <div className="graph__cols" style={cols}>
            {data.map((b, i) => {
              const tps = empty ? [] : b.tps.filter(view.showTouchpoint);
              // Filters remove each channel's listed amounts, so the series shrink by the same share.
              const tt = Math.round(b.tt * view.traffic);
              const wl = Math.round(b.wl * view.wlShare);
              const dm = Math.round(b.dm * view.dmShare);
              const squares: string[] = [];
              if (empty) {
                for (let s = 0; s < MAX_SQUARES; s++) squares.push(SERIES.traffic);
              } else {
                // One dark square per touchpoint, stacked at the bottom of the column.
                for (let s = 0; s < tps.length; s++) squares.push(SERIES.touchpoints);
                // Wishlists and Discord members overlap instead of stacking: both start at the same
                // base, so the column is as tall as the larger one, and the smaller one is drawn
                // in front (its squares at the bottom, the larger one's colour above it).
                const nWl = view.wl && wl ? Math.max(1, Math.round(wl / unit)) : 0;
                const nDm = view.dm && dm ? Math.max(1, Math.round(dm / unit)) : 0;
                const wlSmaller = nWl <= nDm;
                const front = wlSmaller ? SERIES.wishlists : SERIES.members;
                const back = wlSmaller ? SERIES.members : SERIES.wishlists;
                for (let s = 0; s < Math.max(nWl, nDm); s++) squares.push(s < Math.min(nWl, nDm) ? front : back);
                for (let s = 0; s < Math.round(tt / (unit * TRAFFIC_SCALE)); s++) squares.push(SERIES.traffic);
              }
              const shown = squares.slice(0, MAX_SQUARES);
              const left = i > data.length * 0.7;
              const rows = [
                { k: 'Connections', v: String(tps.length), c: SERIES.touchpoints, on: !view.allTpHidden },
                { k: 'TT', v: tt.toLocaleString('en-US'), c: TRAFFIC_SWATCH, on: view.traffic > 0 },
                { k: 'WL', v: wl.toLocaleString('en-US'), c: SERIES.wishlists, on: view.wl },
                { k: 'NDM', v: dm.toLocaleString('en-US'), c: SERIES.members, on: view.dm },
              ].filter((r) => r.on);

              return (
                <div
                  key={i}
                  className={`graph__col ${hover === i ? 'is-hover' : ''} ${tpHover?.startsWith(`${i}:`) ? 'is-tp' : ''}`}
                  onMouseEnter={() => !empty && setHover(i)}
                >
                  {shown.map((color, s) => {
                    const t = tps[s];
                    if (!t) return <span key={s} className="graph__sq" style={{ background: color }} />;
                    const key = `${i}:${t.id}`;
                    return (
                      <span
                        key={s}
                        className="graph__sq graph__sq--tp"
                        style={{ background: color }}
                        aria-label={t.title}
                        onMouseEnter={() => setTpHover(key)}
                        onMouseLeave={() => setTpHover(null)}
                        onClick={() => onOpenTouchpoint(t)}
                      >
                        {tpHover === key && (
                          <>
                            <span className="scrubber__ring" />
                            <TouchpointCard tps={[t]} left={left} onOpen={onOpenTouchpoint} />
                          </>
                        )}
                      </span>
                    );
                  })}
                  {hover === i && (
                    <>
                      <span className="scrubber" />
                      {/* Sits on the centre of the column's top square. */}
                      <span className="scrubber__dot" style={{ bottom: dotBottom(shown.length) }} />
                      <div className={`funnel-tip graph-tip ${left ? 'graph-tip--left' : ''}`} role="tooltip">
                        <div>
                          <p className="t-btn-bold c-1">{b.label}</p>
                          <p className="t-sub2 c-2">{b.sub}</p>
                        </div>
                        {rows.map((r) => (
                          <p key={r.k} className="graph-tip__row t-body-2 c-2">
                            <span className="sq" style={{ background: r.c }} />
                            {r.k}: <b className="c-1">{r.v}</b>
                          </p>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="graph__x" style={cols}>
          {data.map((b, i) =>
            b.tickLabel ? (
              <span key={i} className="graph__tick">
                <i />
                {/* A "\n" in the label (365-day view) puts the year on its own line. */}
                <span className="t-sub2 c-2 graph__tick-text">
                  {b.tickLabel.split('\n').map((line, n) => (
                    <span key={n}>{line}</span>
                  ))}
                </span>
              </span>
            ) : (
              <span key={i} />
            ),
          )}
        </div>
      </div>
    </div>
  );
}
