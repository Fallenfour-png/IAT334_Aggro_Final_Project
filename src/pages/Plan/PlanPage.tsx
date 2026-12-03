import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { parseDate, TODAY } from '../../lib/dates';
import { AppLayout } from '../../components/shell/AppLayout';
import { useStore } from '../../state/store';
import type { Goal } from '../../state/types';
import { GoalsCard, TouchpointsCard } from '../Home/Cards';
import { GoalDialog } from '../Home/GoalDialog';
import { TouchpointDialog } from '../Home/TouchpointDialog';
import { CalendarCard, NextUpHero } from './HeroAndCalendar';
import { EventsSection, FindDialog, FundsSection, OppDetailsDialog, type Opp } from './Opportunities';
import { type CalItem } from './planData';
import '../Home/home.css';
import './plan.css';

type Open =
  | { kind: 'goal'; goal?: Goal; date?: string }
  | { kind: 'opp'; opp: Opp }
  | { kind: 'find'; what: 'fund' | 'event'; date?: string }
  | { kind: 'touchpoint'; id: string }
  | null;

/** Figma "Planner v5 · P1 Default" (3985:73977). */
export function PlanPage() {
  const { state } = useStore();
  const today = parseDate(TODAY);
  const [view, setView] = useState({ year: today.getUTCFullYear(), month: today.getUTCMonth() });
  const [selected, setSelected] = useState<string[]>([]);
  const navigate = useNavigate();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const touchpoint = open?.kind === 'touchpoint' ? state.touchpoints.find((t) => t.id === open.id) : undefined;

  /** "Date link to Calendar": jump the calendar to that day and highlight it. */
  const showOnCalendar = (iso: string) => {
    const d = parseDate(iso);
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
    setSelected([iso]);
    requestAnimationFrame(() => {
      document.getElementById('plan-calendar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openItem = (item: CalItem) => {
    if (item.kind === 'goal') {
      const g = state.goals.find((x) => x.id === item.refId);
      if (g) setOpen({ kind: 'goal', goal: g });
    } else {
      setOpen({ kind: 'opp', opp: { kind: item.kind, id: item.refId } });
    }
  };

  return (
    <AppLayout crumbs={[{ label: 'Home', to: '/home' }, { label: 'Planner' }]}>
      <main className="page">
        <h1 className="t-h2" style={{ color: '#000' }}>
          Planner
        </h1>

        <NextUpHero
          onPickDate={showOnCalendar}
          onFind={(what) => setOpen({ kind: 'find', what })}
          onOpenGoal={(goal) => setOpen({ kind: 'goal', goal })}
          onAddGoal={() => setOpen({ kind: 'goal' })}
        />

        <div className="plan-grid">
          <CalendarCard
            selected={selected}
            onSelect={setSelected}
            view={view}
            onView={setView}
            onOpenItem={openItem}
            onAdd={(kind, date) => {
              if (kind === 'goal') setOpen({ kind: 'goal', date });
              else setOpen({ kind: 'find', what: kind, date });
            }}
          />
          <div className="plan-side" id="events-funds">
            <FundsSection onOpen={(opp) => setOpen({ kind: 'opp', opp })} onFind={() => setOpen({ kind: 'find', what: 'fund' })} />
            <EventsSection onOpen={(opp) => setOpen({ kind: 'opp', opp })} onFind={() => setOpen({ kind: 'find', what: 'event' })} />
          </div>
        </div>

        <div className="dash-row">
          <GoalsCard variant="plan" onAdd={() => setOpen({ kind: 'goal' })} onOpen={(goal) => setOpen({ kind: 'goal', goal })} />
          {/* Same Activity Feed as Home: rows open the touchpoint overlay. */}
          <TouchpointsCard id="activity-feed" onAdd={() => navigate('/connect')} onOpen={(t) => setOpen({ kind: 'touchpoint', id: t.id })} />
        </div>
      </main>

      {open?.kind === 'goal' && <GoalDialog key={open.goal?.id ?? `new-${open.date ?? ''}`} goal={open.goal} defaultDate={open.date} onClose={close} />}
      {open?.kind === 'opp' && <OppDetailsDialog opp={open.opp} onClose={close} onViewMore={(what) => setOpen({ kind: 'find', what })} />}
      {touchpoint && <TouchpointDialog touchpoint={touchpoint} onClose={close} />}
      {open?.kind === 'find' && <FindDialog key={`${open.what}-${open.date ?? ''}`} kind={open.what} date={open.date} onClose={close} />}
    </AppLayout>
  );
}
