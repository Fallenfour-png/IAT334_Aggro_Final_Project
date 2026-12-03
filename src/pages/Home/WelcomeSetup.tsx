import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../lib/icons';
import { newId, useStore } from '../../state/store';
import { withTestData } from '../../state/testData';
import type { AppState, Project } from '../../state/types';
import '../Games/games.css';
import { SEP } from '../../lib/meta';

const seenProgress = new WeakMap<Project, { connect: boolean; goal: boolean }>();

/** Bell notification for the first data arriving. */
function notifyReady(s: AppState): AppState {
  const n = { id: newId('n'), title: `${s.project?.name ?? 'Your game'} is set up: your first week of data is in`, meta: `Dashboard${SEP}Just now`, icon: 'News' as const, unread: true };
  return { ...s, notifications: [n, ...s.notifications] };
}

/** Figma "empty start" / "… selection" frames: the checklist that replaces the project header until setup is finished. */
export function WelcomeSetup({ onAddGoal }: { onAddGoal: () => void }) {
  const { state, update } = useStore();
  const navigate = useNavigate();
  const project = state.project!;
  const connected = state.connections.some((c) => c.connected);
  const hasGoal = state.goals.length > 0;
  const [progress, setProgress] = useState(() => seenProgress.get(project) ?? { connect: connected, goal: hasGoal });
  const [celebrating, setCelebrating] = useState<string[]>([]);
  const [showFinished, setShowFinished] = useState(false);
  const [merging, setMerging] = useState(false);
  const [playEntrance] = useState(() => !project.welcomeSeen);
  const [entranceReady, setEntranceReady] = useState(() => !playEntrance);
  const [mergedBounds, setMergedBounds] = useState<DOMRect | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playEntrance) return;
    update((s) => !s.project || s.project.welcomeSeen ? s : {
      ...s,
      project: { ...s.project, welcomeSeen: true },
    });
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setEntranceReady(true), reducedMotion ? 0 : 3400);
    return () => window.clearTimeout(timer);
  }, [playEntrance, update]);

  useEffect(() => {
    if (!mergedBounds) return;
    const timer = window.setTimeout(() => setShowFinished(true), 500);
    return () => window.clearTimeout(timer);
  }, [mergedBounds]);

  useLayoutEffect(() => {
    const popup = popupRef.current;
    if (!showFinished || !popup || !mergedBounds || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = popup.getBoundingClientRect();
    const dx = mergedBounds.left + mergedBounds.width / 2 - (target.left + target.width / 2);
    const dy = mergedBounds.top + mergedBounds.height / 2 - (target.top + target.height / 2);
    const animations = [popup.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${mergedBounds.width / target.width}, ${mergedBounds.height / target.height})`, backgroundColor: 'var(--accent-tint)', borderColor: 'var(--accent)' },
      { transform: 'translate(0, 0) scale(1)', backgroundColor: '#fff', borderColor: 'var(--border-strong)' },
    ], { duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })];
    for (const child of popup.children) {
      animations.push(child.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 250, fill: 'backwards' }));
    }
    return () => animations.forEach((animation) => animation.cancel());
  }, [showFinished, mergedBounds]);

  useEffect(() => {
    const next = { connect: connected, goal: hasGoal };
    const changed = (['connect', 'goal'] as const).filter((key) => next[key] && !progress[key]);
    if (changed.length && !entranceReady) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      setProgress(next);
      if (changed.length) setCelebrating(reducedMotion ? [] : changed);
      seenProgress.set(project, next);
    }, changed.length && !reducedMotion ? 150 : 0);
    return () => window.clearTimeout(timer);
  }, [project, connected, hasGoal, progress.connect, progress.goal, entranceReady]);

  useEffect(() => {
    if (!entranceReady || !progress.connect || !progress.goal) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      if (reducedMotion) setShowFinished(true);
      else setMerging(true);
    }, reducedMotion ? 0 : 900);
    return () => window.clearTimeout(timer);
  }, [progress.connect, progress.goal, entranceReady]);
  const steps = [
    {
      key: 'connect',
      icon: 'ob-link',
      title: 'Connect Your Platform(s)',
      detail: 'Connect your platform to start tracking performance.',
      done: progress.connect,
      action: progress.connect ? 'Add Another' : 'New Connections',
      onClick: () => navigate('/connect'),
    },
    {
      key: 'goal',
      icon: 'ob-target',
      title: 'Set Your First Goal',
      detail: 'Choose a metric, then set a target and deadline.',
      done: progress.goal,
      action: progress.goal ? 'Add Another Goal' : 'Add a Goal',
      onClick: onAddGoal,
    },
    {
      key: 'game',
      icon: 'ob-game',
      title: 'Add Your Game',
      detail: 'Enter your game’s name and upload an image to get started.',
      done: true,
      action: 'Edit Name',
      onClick: () => navigate('/settings?tab=projects'),
    },
  ];
  const complete = steps.filter((s) => s.done).length;

  return (
    <>
      <section className={`welcome${entranceReady ? ' is-revealed' : ''}`}>
        <span className="welcome__tag">{project.name}</span>
        <h1 className="t-h1 c-1">
          Welcome <span className="welcome__wave">👋</span>
        </h1>
        <p className="welcome__sub">
          <span className="t-h3 c-1">Let’s get your dashboard ready!</span>
          <span className="t-h4" role="status" aria-live="polite">
            <span className="c-1">{complete} of 3</span> <span className="c-3">complete</span>
          </span>
        </p>
      </section>

      <div ref={stepsRef} className={`welcome-steps${entranceReady ? ' is-revealed' : ''}${merging ? ' is-merging' : ''}${showFinished ? ' is-finished' : ''}`} inert={!entranceReady || merging}>
        {steps.map((s) => (
          <article
            key={s.key}
            className={`card welcome-step ${s.done ? 'is-done' : ''} ${celebrating.includes(s.key) ? 'is-completing' : ''}`}
            onAnimationEnd={(event) => {
              if (s.key === 'goal' && event.animationName === 'welcome-merge' && event.target === event.currentTarget) setMergedBounds(event.currentTarget.getBoundingClientRect());
            }}
          >
            <span className="welcome-step__icon">
              <Icon name={s.icon} size={22} />
            </span>
            <p className="welcome-step__title">
              {s.title}
              {s.done && <Icon name="ob-check" size={19} />}
            </p>
            <p className="t-body welcome-step__detail">{s.detail}</p>
            <button type="button" className={`welcome-step__btn ${s.done ? 'is-outline' : ''}`} onClick={s.onClick}>
              {s.action}
              {!s.done && <Icon name="plus-white-16" size={16} tint />}
            </button>
          </article>
        ))}
      </div>

      {!entranceReady && (
        <button type="button" className="welcome-skip t-btn" aria-label="Skip welcome animation" onClick={() => {
          setEntranceReady(true);
          window.requestAnimationFrame(() => stepsRef.current?.querySelector('button')?.focus());
        }}>
          Skip
        </button>
      )}

      {complete === 3 && showFinished &&
        createPortal(
          <div className="scrim welcome-finished-scrim">
            <div ref={popupRef} className="ob-dialog ob-done welcome-finished-dialog" style={{ width: 759 }} role="dialog" aria-modal="true">
              <Icon name="ob-bigcheck" size={63} />
              <p className="t-h3" style={{ color: '#000' }}>
                All Set Up!
              </p>
              <p className="ob-done__sub">Congrats! {project.name} is now ready to go.</p>
              <button
                type="button"
                className="ob-btn ob-btn--primary ob-open"
                onClick={() =>
                  // Finishing setup fills the dashboard with test data for what was connected.
                  update(
                    (st) =>
                      withTestData({
                        ...notifyReady(st),
                        project: st.project && { ...st.project, setupDone: true },
                      }),
                    `${project.name} is ready`,
                  )
                }
              >
                Finish
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
