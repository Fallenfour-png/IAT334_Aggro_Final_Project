import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../components/shell/AppLayout';
import { useStore } from '../../state/store';
import type { Goal } from '../../state/types';
import { FindDialog, OppDetailsDialog } from '../Plan/Opportunities';
import { ConversionCard, EventsFundsCard, GoalsCard, TouchpointsCard, type OppRef } from './Cards';
import { GoalDialog } from './GoalDialog';
import { DashboardRange, ProjectHeader } from './HeaderSection';
import { KpiCarousel } from './KpiCarousel';
import { TouchpointDialog } from './TouchpointDialog';
import { WelcomeSetup } from './WelcomeSetup';
import './home.css';

type Open =
  | { kind: 'goal'; goal?: Goal }
  | { kind: 'opp'; opp: OppRef }
  | { kind: 'find'; what: 'all' | 'event' | 'fund' }
  | { kind: 'touchpoint'; id: string }
  | null;

export function HomePage() {
  const { state } = useStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  // Touchpoints are managed on Connect ("View touchpoints →").
  const newTouchpoint = () => navigate('/connect');
  const setup = state.project?.setupDone === false;
  const touchpoint = open?.kind === 'touchpoint' ? state.touchpoints.find((t) => t.id === open.id) : undefined;

  return (
    <AppLayout crumbs={[{ label: 'Home' }]}>
      <main className={`page${setup ? ' page--welcome' : ''}`}>
        {setup ? (
          <WelcomeSetup onAddGoal={() => setOpen({ kind: 'goal' })} />
        ) : (
          <>
            <ProjectHeader onOpenTouchpoint={(t) => setOpen({ kind: 'touchpoint', id: t.id })} />
            <DashboardRange />
            <KpiCarousel />
          </>
        )}
        {/* Figma Home v5 (3985:73814): Goals | Events & Funds, then Conversion Points | Activity Feed. */}
        {!setup && (
          <>
            <div className="dash-row">
              <GoalsCard onAdd={() => setOpen({ kind: 'goal' })} onOpen={(goal) => setOpen({ kind: 'goal', goal })} />
              <EventsFundsCard onOpen={(opp) => setOpen({ kind: 'opp', opp })} onFind={(what) => setOpen({ kind: 'find', what })} />
            </div>
            <div className="dash-row">
              <ConversionCard />
              <TouchpointsCard onAdd={newTouchpoint} onOpen={(t) => setOpen({ kind: 'touchpoint', id: t.id })} />
            </div>
          </>
        )}
      </main>

      {open?.kind === 'goal' && <GoalDialog key={open.goal?.id ?? 'new'} goal={open.goal} onClose={close} />}
      {open?.kind === 'opp' && <OppDetailsDialog opp={open.opp} onClose={close} onViewMore={(what) => setOpen({ kind: 'find', what })} />}
      {open?.kind === 'find' && <FindDialog kind={open.what} onClose={close} />}
      {touchpoint && <TouchpointDialog touchpoint={touchpoint} onClose={close} />}
    </AppLayout>
  );
}
