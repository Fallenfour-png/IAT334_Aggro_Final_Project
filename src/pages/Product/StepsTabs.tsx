import { useRef, useState, type KeyboardEvent } from 'react';
import addGame from '../../assets/marketing/add-game.webp';
import connectOverview from '../../assets/marketing/connect-overview.webp';
import addGoal from '../../assets/marketing/add-goal.webp';

const STEPS = [
  { title: 'Create your project', body: 'Add your game, cover art, campaign and launch date.', img: addGame, alt: 'The Add a game dialog on the Games screen' },
  { title: 'Connect your platforms', body: 'Link Steam, Discord, YouTube, TikTok and itch.io. Aggro keeps them in sync for you.', img: connectOverview, alt: 'Connected Apps with Discord, Steamworks, YouTube and TikTok' },
  { title: 'Set your first goal', body: 'Pick a target like 25,000 wishlists by launch and watch progress update on its own.', img: addGoal, alt: 'The Add Goal dialog on the Home page' },
];

/** Figma component "How it works" (Default / Variant2 / Variant3): pick a step to see that screen. */
export function StepsTabs() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + STEPS.length) % STEPS.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section className="mk-section mk-surface mk-steps">
      <h2 className="mk-h2 mk-center">Up and running in three steps.</h2>
      <div className="mk-steps__body">
        <div className="mk-steps__list" role="tablist" aria-label="Getting started" aria-orientation="vertical" onKeyDown={onKey}>
          {STEPS.map((s, i) => (
            <button
              key={s.title}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`mk-step-tab-${i}`}
              aria-selected={active === i}
              aria-controls="mk-step-panel"
              tabIndex={active === i ? 0 : -1}
              className={`mk-step${active === i ? ' is-active' : ''}`}
              onClick={() => setActive(i)}
            >
              <span className="mk-step__num">{i + 1}</span>
              <span className="mk-step__copy">
                <span className="mk-h4">{s.title}</span>
                <span className="mk-body-2">{s.body}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="mk-shot mk-steps__shot" id="mk-step-panel" role="tabpanel" aria-labelledby={`mk-step-tab-${active}`}>
          {STEPS.map((s, i) => (
            <img key={s.title} src={s.img} alt={active === i ? s.alt : ''} aria-hidden={active !== i} className={active === i ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </section>
  );
}
