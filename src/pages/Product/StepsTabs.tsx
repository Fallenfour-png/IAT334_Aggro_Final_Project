import { useRef, useState, type KeyboardEvent } from 'react';
import addGameVideo from '../../assets/marketing/videos/add-game.mp4?url';
import connectDiscordVideo from '../../assets/marketing/videos/connect-discord.mp4?url';
import setFirstGoalVideo from '../../assets/marketing/videos/set-first-goal.mp4?url';
import { shot, sizes, zoom } from './shots';
import { StepVideo } from './StepVideo';

/** Step frames are 712×402: zoomed so each dialog shows whole with a margin; the list starts at the sidebar edge. */
const FRAME = 712 / 402;

const addGame = shot('add-game');
const connectOverview = shot('connect-overview');
const addGoal = shot('add-goal');

const STEPS = [
  { title: 'Add your game', body: 'Add your game, cover art, campaign and launch date.', img: addGame, video: addGameVideo, crop: zoom('add-game', FRAME, 0.11, 0.11, 0.78), alt: 'The Add a game dialog on the Games screen' },
  { title: 'Connect your platforms', body: 'Link Steam, Discord, YouTube, TikTok, Instagram, Patreon and itch.io. Aggro keeps them in sync for you.', img: connectOverview, video: connectDiscordVideo, crop: zoom('connect-overview', FRAME, 80 / 1440, 0, 1 - 80 / 1440), alt: 'Connected Apps with Discord, Steamworks, YouTube and TikTok' },
  { title: 'Set your first goal', body: 'Pick a target like 25,000 wishlists by launch and watch progress update on its own.', img: addGoal, video: setFirstGoalVideo, crop: zoom('add-goal', FRAME, 0.156, 0.157, 0.69), alt: 'The Add Goal dialog on the Home page' },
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
            <img
              key={s.title}
              {...s.img}
              sizes={sizes(Math.round(712 * parseFloat(s.crop.w) / 100), Math.round(952 * parseFloat(s.crop.w) / 100))}
              alt={active === i ? s.alt : ''}
              aria-hidden={active !== i}
              className={`mk-shot__crop${active === i ? ' is-active' : ''}`}
              style={{ width: s.crop.w, height: s.crop.h, left: s.crop.left, top: s.crop.top }}
            />
          ))}
          <StepVideo key={active} src={STEPS[active].video} />
        </div>
      </div>
    </section>
  );
}
