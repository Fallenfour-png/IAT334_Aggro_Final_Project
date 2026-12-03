import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { CtaBand } from './CtaBand';
import { StepsTabs } from './StepsTabs';
import { useTryDemo } from './useTryDemo';
import iconTrend from '../../assets/marketing/icon-trend.svg';
import iconGrid from '../../assets/marketing/icon-grid.svg';
import iconChart from '../../assets/marketing/icon-chart.svg';
import iconCalendar from '../../assets/marketing/icon-calendar.svg';
import iconGamepad from '../../assets/marketing/icon-gamepad.svg';
import logoSteam from '../../assets/marketing/logo-steam.svg';
import logoDiscord from '../../assets/marketing/logo-discord.svg';
import logoYoutube from '../../assets/marketing/logo-youtube.svg';
import logoTiktok from '../../assets/marketing/logo-tiktok.svg';
import logoItch from '../../assets/marketing/logo-itch.svg';
import logoInstagram from '../../assets/marketing/logo-instagram.svg';
import logoPatreon from '../../assets/marketing/logo-patreon.svg';
import logoTiktokAccent from '../../assets/marketing/logo-tiktok-accent.svg';
import { shot, sizes, zoom, type Shot } from './shots';
import { APP_TITLE } from './ProductLayout';

const homeDashboard = shot('home-dashboard');
const featureAnalytics = shot('feature-analytics');
const featurePlanner = shot('feature-planner');
const featureFind = shot('feature-find');

const PLATFORMS = [
  { name: 'Steam', logo: logoSteam, w: 26, h: 29.7 },
  { name: 'Discord', logo: logoDiscord, w: 26, h: 23.111 },
  { name: 'YouTube', logo: logoYoutube, w: 26, h: 23.111 },
  { name: 'TikTok', logo: logoTiktok, w: 21, h: 24 },
  { name: 'Instagram', logo: logoInstagram, w: 24, h: 24 },
  { name: 'Patreon', logo: logoPatreon, w: 22, h: 22 },
  { name: 'itch.io', logo: logoItch, w: 24, h: 24 },
];

const REASONS = [
  { icon: iconGrid, title: 'One place for everything', body: 'All seven platforms in one dashboard, instead of tabs and spreadsheets.' },
  { icon: iconChart, title: 'Know what’s working', body: 'Every post, press feature and event is traced back to the wishlists it brought in.' },
  { icon: iconCalendar, title: 'Never miss your moment', body: 'Festival and fund deadlines sit on your Planner with a countdown.' },
  { icon: iconGamepad, title: 'Made for developers', body: 'Plain-language labels and simple goals, so you don’t need a marketing background.' },
];

type Crop = { w: string; h: string; left: string; top: string };

/** Feature frames are 640×420; zoomed in where the subject fits whole (overlays always stay fully visible). */
const FEATURE_FRAME = 640 / 420;

const FEATURES: { title: string; body: string; bullets: string[]; img: Shot; alt: string; crop?: Crop }[] = [
  {
    title: 'See the bigger picture behind your game’s growth.',
    body: 'See how your marketing activities line up with changes in wishlists and player engagement, giving you the context to make your next move.',
    bullets: ['Goals with live progress toward your targets', 'Key metrics from every connected platform', 'An activity feed of your latest posts and press'],
    img: homeDashboard,
    alt: 'Key metrics and goals on the Hollow Signal Home dashboard',
    crop: zoom('home-dashboard', FEATURE_FRAME, 80 / 1440, 0.32, 0.72),
  },
  {
    title: 'Find out which activities actually work.',
    body: 'Compare posts, press features and storefront updates side by side, and follow each one from views to wishlists.',
    bullets: ['Per-activity and per-platform breakdowns', 'Conversion from impressions to wishlists', 'Clear notes on where every number comes from'],
    img: featureAnalytics,
    alt: 'Analytics with the Overview panel, Insights chart and Key Metrics',
    crop: { w: '158.15%', h: '132.39%', left: '-31.82%', top: '-7.65%' },
  },
  {
    title: 'Map out your road to launch.',
    body: 'Turn what you’ve learned into a marketing plan that works around your game’s key dates, so your time and effort go where they matter most.',
    bullets: ['A calendar of goals, events and fund deadlines', 'Goals with targets and optional due dates', 'Hover any day to preview what’s coming up'],
    img: featurePlanner,
    alt: 'The Planner with the next event, goal progress and calendar',
  },
  {
    title: 'Don’t miss your game’s moment to shine.',
    body: 'Discover upcoming festivals, showcases and funding programs that could put your game in front of new players, then keep every deadline in one place.',
    bullets: ['Find events and funds that fit your game', 'Location, dates, deadlines and organizers at a glance', 'Schedule them straight into your Planner'],
    img: featureFind,
    alt: 'The Find Events & Funds search over the Home page',
  },
];

const FUNNEL = [
  { label: 'Views', value: '38,400', note: 'Everyone who watched it', width: 520 },
  { label: 'Store page visits', value: '2,150', note: '5.6% clicked through to Steam', width: 363 },
  { label: 'Followers', value: '312', note: 'New followers on TikTok', width: 292 },
  { label: 'Wishlists', value: '84', note: '3.9% of visitors wishlisted', width: 181 },
];
/** Bar widths are Figma's px at the 772px funnel column, kept as a share of the column. */
const FUNNEL_COL = 772;

/** Figma "Landing page · v2 · Colour" (46:220). */
export function LandingPage() {
  const tryDemo = useTryDemo();
  const funnel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.title = 'Aggro';
    // The app pages don't set their own title, so hand back the app's one when leaving.
    return () => {
      document.title = APP_TITLE;
    };
  }, []);

  // The funnel bars grow in the first time they scroll into view (skipped with reduced motion).
  useEffect(() => {
    const el = funnel.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.85) return;
    el.classList.add('is-armed');
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add('is-in');
        io.disconnect();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <section className="mk-hero">
        <div className="mk-hero__copy">
          <h1 className="mk-display">
            Make every marketing
            <br />
            move count.
          </h1>
          <p className="mk-lead">
            A marketing dashboard for solo developers and small indie studios. See which posts, events and updates actually move your wishlists.
          </p>
          <div className="mk-actions">
            <button type="button" className="mk-btn mk-btn--primary" onClick={tryDemo}>
              Try live demo
            </button>
            <Link to="/how-it-works" className="mk-btn mk-btn--outline">
              How it works
            </Link>
          </div>
        </div>
        <div className="mk-hero__visual">
          <div className="mk-shot mk-shot--top mk-hero__shot">
            <img {...homeDashboard} sizes={sizes(662, 902)} alt="The Home dashboard for the Hollow Signal demo game" />
          </div>
          <div className="mk-float-stat">
            <span className="mk-icon-tile">
              <img src={iconTrend} alt="" width={20} height={20} />
            </span>
            <span className="mk-float-stat__text">
              {/* Matches the Top Performer in the dashboard behind it (press feature, +221) */}
              <span className="mk-h4">+221 wishlists</span>
              <span className="mk-body-2 mk-c2">from one press feature this week</span>
              <span className="mk-caption mk-c3">Sample data</span>
            </span>
          </div>
        </div>
      </section>

      <section className="mk-works">
        <p className="mk-h4">Works with</p>
        {PLATFORMS.map((p) => (
          <span key={p.name} className="mk-works__item">
            <img src={p.logo} alt="" width={p.w} height={p.h} />
            <span className="mk-h4">{p.name}</span>
          </span>
        ))}
      </section>

      <section className="mk-section mk-surface mk-why">
        <div className="mk-why__heading">
          <h2 className="mk-h2">You post everywhere. You can’t tell what’s working.</h2>
          <p className="mk-body-m">
            Aggro brings the marketing side of your launch into one place, so you can see what pays off and get back to building.
          </p>
        </div>
        <div className="mk-why__grid">
          {REASONS.map((r) => (
            <article key={r.title} className="mk-card mk-reason">
              <span className="mk-icon-tile">
                <img src={r.icon} alt="" width={20} height={20} />
              </span>
              <h3 className="mk-h4">{r.title}</h3>
              <p className="mk-body-m">{r.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mk-section mk-features" id="features">
        <h2 className="mk-h2 mk-center">Everything you need from announcement to launch.</h2>
        <div className="mk-features__rows">
          {FEATURES.map((f, i) => (
            <div key={f.title} className={`mk-feature${i % 2 ? ' mk-feature--flip' : ''}`}>
              <div className="mk-feature__copy">
                <h3 className="mk-h3">{f.title}</h3>
                <p className="mk-body">{f.body}</p>
                <ul className="mk-bullets mk-bullets--accent">
                  {f.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
              <div className="mk-shot mk-feature__shot">
                <img
                  src={f.img.src}
                  srcSet={f.img.srcSet}
                  sizes={sizes(Math.round(640 * (f.crop ? parseFloat(f.crop.w) / 100 : 1)), Math.round(823 * (f.crop ? parseFloat(f.crop.w) / 100 : 1)))}
                  alt={f.alt}
                  className={f.crop ? 'mk-shot__crop' : undefined}
                  style={f.crop && { width: f.crop.w, height: f.crop.h, left: f.crop.left, top: f.crop.top }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mk-section mk-indigo mk-traced">
        <div className="mk-traced__heading">
          <h2 className="mk-h2">One post, traced to wishlists.</h2>
          <p className="mk-body-m">
            Pick any activity and follow it from views to store visits to wishlists, so you know what’s worth doing again.
          </p>
        </div>
        <div className="mk-traced__showcase">
          <article className="mk-post">
            <div className="mk-post__platform">
              <span className="mk-icon-tile mk-icon-tile--10">
                <img src={logoTiktokAccent} alt="" width={18} height={21} />
              </span>
              <span className="mk-post__meta">
                <span className="mk-body-m">TikTok</span>
                <span className="mk-body-2 mk-c3">Posted Nov 28, 2026</span>
              </span>
            </div>
            <p className="mk-h4">Devlog #12: First look at the boss fight</p>
            <span className="mk-chip mk-caption">Top TikTok this week</span>
          </article>
          <div ref={funnel} className="mk-funnel">
            {FUNNEL.map((s, i) => (
              <div key={s.label} className="mk-funnel__stage">
                <div className={`mk-funnel__bar mk-funnel__bar--${i + 1}`} style={{ width: `${(s.width / FUNNEL_COL) * 100}%` }}>
                  <span>{s.label}</span>
                  <span>{s.value}</span>
                </div>
                <p className="mk-body">{s.note}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="mk-body-2">Sample data from the Hollow Signal demo game.</p>
      </section>

      <StepsTabs />

      <CtaBand title="See Aggro in action." sub="Explore the Hollow Signal demo game, or read how we designed it." />
    </>
  );
}
