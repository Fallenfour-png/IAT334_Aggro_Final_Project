import { useEffect } from 'react';
import { CtaBand } from './CtaBand';
import homeDashboard from '../../assets/marketing/home-dashboard.webp';
import addGame from '../../assets/marketing/add-game.webp';
import connectTiktok from '../../assets/marketing/connect-tiktok.webp';
import addGoal from '../../assets/marketing/add-goal.webp';
import plannerAdd from '../../assets/marketing/planner-add.webp';
import analyticsInsights from '../../assets/marketing/analytics-insights.webp';

const STEPS = [
  {
    title: 'Add your game',
    body: 'Create a space for each game you are marketing. Add the title and cover, invite your team, and set your launch date.',
    points: ['Upload cover art', 'Invite teammates', 'Set your launch date'],
    img: addGame,
    alt: 'The Add a game dialog on the Games screen',
  },
  {
    title: 'Connect your platforms',
    body: 'Link Steam, Discord, YouTube, TikTok and itch.io once, then choose what Aggro tracks on each platform.',
    points: ['Choose what to track per platform', 'Pick what counts in your reports', 'Disconnect anytime'],
    img: connectTiktok,
    alt: 'The TikTok connection settings on Connected Apps',
  },
  {
    title: 'Set your first goal',
    body: 'Pick a target like 25,000 wishlists by launch. Progress updates on its own from your connected data.',
    points: ['Choose a type and target', 'Add due date', 'On track and Behind labels'],
    img: addGoal,
    alt: 'The Add Goal dialog on the Home page',
  },
  {
    title: 'Plan your campaign',
    body: 'Put posts, showcases and fund deadlines on one calendar. Add events straight from Events & Funds.',
    points: ['Month and week views', 'Countdown to what is next', 'Schedule from any event'],
    img: plannerAdd,
    alt: 'The Planner calendar with the add menu open on a day',
  },
  {
    title: 'See what worked',
    body: 'Analytics lines up every post and event against your wishlist curve, so you know what to do more of.',
    points: ['Wishlist trend with markers', 'Compare time ranges', 'Data source on every chart'],
    img: analyticsInsights,
    alt: 'The Analytics Insights chart and Key Metrics',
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
  }, []);

  return (
    <>
      <section className="mk-surface mk-how-hero">
        <h1 className="mk-display">From first wishlist to launch day.</h1>
        <p className="mk-lead">Set up in ten minutes or less, then let Aggro keep your numbers, goals and dates in one place while you build.</p>
        <div className="mk-shot mk-shot--top mk-peek">
          <img src={homeDashboard} alt="The Home dashboard for the Hollow Signal demo project" />
        </div>
      </section>

      <section className="mk-section mk-timeline">
        <ol className="mk-timeline__list">
          {STEPS.map((s, i) => (
            <li key={s.title} className="mk-tl-step">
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
                  <img src={s.img} alt={s.alt} />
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

      <CtaBand title="Plan the launch. Grow the audience." large />
    </>
  );
}
