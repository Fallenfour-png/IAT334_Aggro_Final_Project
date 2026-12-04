import { useEffect, useRef, useState } from 'react';
import { shot, sizes, zoom } from './shots';
import { APP_TITLE } from './ProductLayout';
import { StepClip } from './StepClip';
import addGameClip from '../../assets/marketing/clips/step-add-game.webm';
import connectClip from '../../assets/marketing/clips/step-connect.webm';
import goalClip from '../../assets/marketing/clips/step-goal.webm';
import plannerClip from '../../assets/marketing/clips/step-planner.webm';
import analyticsClip from '../../assets/marketing/clips/step-analytics.webm';

/** Timeline frames are 668×377: dialogs show whole (the TikTok dialog and the calendar fill the shot, so no zoom). */
const FRAME = 668 / 377;

const homeDashboard = shot('home-dashboard');
const addGame = shot('add-game');
const connectTiktok = shot('connect-tiktok');
const addGoal = shot('add-goal');
const plannerAdd = shot('planner-add');
const analyticsInsights = shot('analytics-insights');

const STEPS = [
  {
    title: 'Add your game',
    body: 'Create a space for each game you are marketing. Add the title and cover, invite your team, and set your launch date.',
    points: ['Upload cover art', 'Invite teammates', 'Set your launch date'],
    img: addGame,
    crop: zoom('add-game', FRAME, 0.11, 0.11, 0.78),
    alt: 'The Add a game dialog on the Games screen',
    clip: addGameClip,
  },
  {
    title: 'Connect your platforms',
    body: 'Link Steam, Discord, YouTube, TikTok, Instagram, Patreon and itch.io once, then choose what Aggro tracks on each platform.',
    points: ['Choose what to track per platform', 'Pick what counts in your reports', 'Disconnect anytime'],
    img: connectTiktok,
    crop: zoom('connect-tiktok', FRAME, 0, 0, 1),
    alt: 'The TikTok connection settings on Connected Apps',
    clip: connectClip,
  },
  {
    title: 'Set your first goal',
    body: 'Pick a target like 25,000 wishlists by launch. Progress updates on its own from your connected data.',
    points: ['Choose a type and target', 'Add due date', 'On track and Behind labels'],
    img: addGoal,
    crop: zoom('add-goal', FRAME, 0.156, 0.157, 0.69),
    alt: 'The Add Goal dialog on the Home page',
    clip: goalClip,
  },
  {
    title: 'Plan your campaign',
    body: 'Put posts, showcases and fund deadlines on one calendar. Add events straight from Events & Funds.',
    points: ['Month view with a year picker', 'Countdown to what is next', 'Schedule from any event'],
    img: plannerAdd,
    crop: zoom('planner-add', FRAME, 0, 0, 1),
    alt: 'The Planner calendar with the add menu open on a day',
    clip: plannerClip,
  },
  {
    title: 'See what worked',
    body: 'Analytics lines up every post and event against your wishlist curve, so you know what to do more of.',
    points: ['Wishlist trend with markers', 'Compare time ranges', 'Filter by platform or activity'],
    img: analyticsInsights,
    crop: zoom('analytics-insights', FRAME, 80 / 1440, 0, 1 - 80 / 1440),
    alt: 'The Analytics Insights chart and Key Metrics',
    clip: analyticsClip,
  },
];

const WEEK = [
  { title: 'Check your dashboard', body: 'See wishlists, followers and members since last week, with the top performing post.' },
  { title: 'Plan the next push', body: 'Schedule posts around an upcoming festival and add a fund deadline from Events & Funds.' },
  { title: 'Review what worked', body: 'Open Analytics to see which activity moved wishlists, then update your goals.' },
];

/** Figma "How it works page · Colour" (46:54). */
export function HowItWorksPage() {
  useEffect(() => {
    document.title = 'How it works · Aggro';
    // The app pages don't set their own title, so hand back the app's one when leaving.
    return () => {
      document.title = APP_TITLE;
    };
  }, []);

  // Scroll progress on the timeline: each line fills toward the next step and a step's circle
  // turns blue once it passes the trigger line. Content fades in the first time a step scrolls in.
  const timeline = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(-1);
  const [revealed, setRevealed] = useState(-1);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const list = timeline.current;
    if (!list) return;
    const steps = Array.from(list.children) as HTMLElement[];

    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const trigger = vh * 0.55;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let reached = -1;
      let seen = -1;
      steps.forEach((step, i) => {
        const num = step.querySelector('.mk-tl-step__num')?.getBoundingClientRect();
        const line = step.querySelector<HTMLElement>('.mk-tl-step__line');
        if (num && num.top + num.height / 2 <= trigger) reached = i;
        if (step.getBoundingClientRect().top < vh * 0.85) seen = i;
        if (line) {
          const box = line.getBoundingClientRect();
          const fill = box.height > 0 ? (trigger - box.top) / box.height : 0;
          line.style.setProperty('--fill', String(atBottom ? 1 : Math.min(1, Math.max(0, fill))));
        }
      });
      if (atBottom) reached = steps.length - 1;
      setCurrent(reached);
      setRevealed((prev) => Math.max(prev, seen));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // Steps already on screen when the page opens show straight away (same render as arming), so nothing blinks.
    update();
    setArmed(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const stepClass = (i: number) =>
    ['mk-tl-step', i <= current && 'is-reached', i === current && 'is-current', i <= revealed && 'is-revealed']
      .filter(Boolean)
      .join(' ');

  return (
    <>
      <section className="mk-surface mk-how-hero">
        <h1 className="mk-display">From first wishlist to launch day.</h1>
        <p className="mk-lead">Set up in ten minutes or less, then let Aggro keep your numbers, goals and dates in one place while you build.</p>
        <div className="mk-shot mk-shot--top mk-peek">
          <img {...homeDashboard} sizes={sizes(1120, 1360)} alt="The Home dashboard for the Hollow Signal demo game" />
        </div>
      </section>

      <section className="mk-section mk-timeline">
        <ol ref={timeline} className={`mk-timeline__list${armed ? ' is-armed' : ''}`}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={stepClass(i)}>
              <div className="mk-tl-step__rail" aria-hidden>
                <span className="mk-tl-step__num">{i + 1}</span>
                <span className="mk-tl-step__line" />
              </div>
              <div className="mk-tl-step__body">
                <div className="mk-tl-step__copy">
                  <p className="mk-eyebrow">Step {i + 1}</p>
                  <h2 className="mk-h3">{s.title}</h2>
                  <p className="mk-body">{s.body}</p>
                  <ul className="mk-bullets mk-bullets--points">
                    {s.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div className="mk-shot mk-tl-step__shot">
                  <img
                    {...s.img}
                    sizes={sizes(Math.round(668 * parseFloat(s.crop.w) / 100), Math.round(908 * parseFloat(s.crop.w) / 100))}
                    alt={s.alt}
                    className="mk-shot__crop"
                    style={{ width: s.crop.w, height: s.crop.h, left: s.crop.left, top: s.crop.top }}
                  />
                  <StepClip src={s.clip} label={s.title} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mk-section mk-surface mk-week">
        <h2 className="mk-h2">What a normal week looks like.</h2>
        <div className="mk-week__days">
          {WEEK.map((d) => (
            <article key={d.title} className="mk-card mk-week__day">
              <h3 className="mk-h4">{d.title}</h3>
              <p className="mk-body">{d.body}</p>
            </article>
          ))}
        </div>
      </section>

    </>
  );
}
