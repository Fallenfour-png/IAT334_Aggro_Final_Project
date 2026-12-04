import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Lightbox, type LightboxItem } from './Lightbox';
import { ProcessSubNav } from './ProcessSubNav';
import { Sitemap } from './Sitemap';
import { useTryDemo } from './useTryDemo';
import { GITHUB_URL } from './ProductLayout';
import placeholderIcon from '../../assets/marketing/p-placeholder.svg';
import { shot, sizes, type Shot } from './shots';
import { APP_TITLE } from './ProductLayout';

const competitor = shot('p-competitor');
const competitorThumb = shot('p-competitor-thumb');
const earlyHome = shot('p-early-home');
const earlyCalendar = shot('p-early-calendar');
const homeDashboard = shot('home-dashboard');
const liveAnalytics = shot('final-analytics');
const tFunds = shot('t-funds');
const plannerAdd = shot('planner-add');
const featureFind = shot('feature-find');

/** Figma image fills that are scaled/offset inside their frame (percent of the frame). */
type Crop = { w?: string; h?: string; left?: string; top?: string };

/** A framed screenshot; `slot` is the frame's width at 1440 and at 1920 (a crop wider than the frame scales it up). */
function ShotFrame({
  img,
  slot,
  alt = '',
  crop,
  className = '',
  style,
}: {
  img: Shot;
  slot: [number, number];
  alt?: string;
  crop?: Crop;
  className?: string;
  style?: CSSProperties;
}) {
  const k = crop?.w ? parseFloat(crop.w) / 100 : 1;
  return (
    <div className={`mk-shot ${className}`} style={style}>
      <img
        src={img.src}
        srcSet={img.srcSet}
        sizes={sizes(Math.round(slot[0] * k), Math.round(slot[1] * k))}
        alt={alt}
        className={crop ? 'mk-shot__crop' : undefined}
        style={crop && { width: crop.w ?? '100%', height: crop.h ?? '100%', left: crop.left ?? 0, top: crop.top ?? 0 }}
      />
    </div>
  );
}

const EVOLUTION: { n: string; label: string; img: Shot; crop: Crop }[] = [
  { n: '01', label: 'Competitor research', img: competitorThumb, crop: { h: '134.65%' } },
  { n: '02', label: 'Early prototype', img: earlyHome, crop: { w: '118.42%' } },
  { n: '03', label: 'Usability testing', img: earlyCalendar, crop: { w: '125.49%' } },
  { n: '04', label: 'Final design', img: homeDashboard, crop: { h: '104.17%' } },
];

const META = [
  { label: 'COURSE', lines: ['IAT 334 · D101', 'Simon Fraser University'] },
  { label: 'TEACHING TEAM', lines: ['Paul Brokenshire (instructor)', 'Aimi Gabdulkhamit (TA)'] },
  { label: 'DELIVERABLE', lines: ['Web app', 'Live on GitHub Pages'] },
];

const RESEARCH_STATS = [
  { n: '12', title: 'Interviews', body: 'Formal: 1 developer, 2 co-op students, 4 students. Informal: 3 developers and a game dev non-profit.' },
  { n: '7', title: 'Industry surveys', body: 'Plus field research at the 2026 Full Indie Summit and Full Indie meetups.' },
  { n: '3', title: 'Industry reports', body: '2026 Unity Report, 2026 GDC Report and the 2024 Quiver case study.' },
  { n: '10', title: 'Industry articles', body: 'Plus talks, r/gamedev, r/indiedev and Discords like Game Dev League.' },
];

const PROBLEMS = ['Finding collaborators', 'School to industry gap', 'A rising skill floor', 'Funding and grants'];

const DIRECTIONS = [
  { title: 'Opportunity Radar', body: 'Maps grants, tax credits, incubators and events by career stage, so small teams don’t miss support.', for: 'For: Indie developers and small studios in B.C.' },
  { title: 'Team Up', body: 'Helps developers find collaborators across disciplines and agree on how they’ll work together.', for: 'For: Students, co-ops, recent grads and hobbyists.' },
  { title: 'Skill Check', body: 'Curated quizzes and tasks by role, difficulty and skill to spot gaps in knowledge while supporting growth.', for: 'For: Students and juniors learning a new role.' },
];

const SOURCES = ['Developer interviews', 'A marketing strategist', 'Non-profits', 'GDC Festival of Gaming', 'Full Indie Summit'];

const FINDINGS = [
  { title: '1 in 4 studios', body: 'use diversified revenue streams like crowdfunding, government funding, merch and collaborations.' },
  { title: 'Many touchpoints', body: 'Campaigns mix social media, word of mouth, conventions, press, influencers and ads.' },
  { title: 'Many conversion points', body: 'Storefronts, crowdfunding, merch stores and community hubs change role as development moves on.' },
  { title: 'Data changes strategy', body: 'Dashboard insights change hooks, CTAs and which touchpoint gets the effort.' },
];

const PERSONAS = [
  {
    name: 'Maya',
    meta: '27 · Solo indie developer',
    quote: '“I post every week, but I have no idea which posts actually get me wishlists.”',
    bio: 'A former QA tester making her first commercial game, a cozy farming roguelite, with a freelance artist. Her Steam page has been live for four months; she posts TikToks and devlogs and runs a small Discord, all tracked in a messy spreadsheet.',
    goals: ['Build enough wishlists for a strong launch', 'Know which marketing is worth her time', 'Apply for funding next year'],
    pains: ['Can’t connect posts to wishlist growth', 'Marketing takes time from development', 'Finds out about showcases and grants too late'],
  },
  {
    name: 'Daniel',
    meta: '31 · Indie studio co-founder',
    quote: '“Publishers want proof people care about our game, and it’s spread across five platforms.”',
    bio: 'Co-founded a four-person studio and handles business and marketing on top of design. Their game has a demo, 4,000 wishlists and one festival showcase. He’s preparing a publisher pitch and a CMF application.',
    goals: ['Prove market interest to publishers and funders', 'Build credibility through events and press', 'Spend less time on pitch materials'],
    pains: ['Data is scattered across platforms', 'Pulling evidence together takes days', 'Unsure which events are worth the cost'],
  },
];

const JOURNEY = [
  { step: 'Setup', quote: '“I want all of my data in one place.”', note: 'Her data is everywhere and needs one home.', handles: ['App dashboards', 'Conversion points', 'UTM links'] },
  { step: 'Planning', quote: '“What are my goals before the showcase? Are there funds or events I can apply for?”', note: 'Clear targets and deadlines, because her time is limited.', handles: ['Key metrics', 'Goals', 'Key dates / milestones'] },
  { step: 'Insight', quote: '“Which touchpoint works best for each of my goals?”', note: 'She needs to know what works before spending more time on it.', handles: ['Data compiling', 'Multi-channel insights'] },
  { step: 'Adjustment', quote: '“I’ll work on what works and drop what doesn’t.”', note: 'Every hour on marketing is an hour taken from development.', handles: ['Strategy changes', 'Content changes'] },
  { step: 'Next steps', quote: '“Now I can show publishers and funders my game.”', note: 'Evidence of market interest for funding and publishing.', handles: ['Government funding', 'Publisher pitching'] },
];

const HEADINGS = [
  { name: 'Heading 1', size: '48 pt', cls: 'mk-h1' },
  { name: 'Heading 2', size: '36 pt', cls: 'mk-h2' },
  { name: 'Heading 3', size: '28 pt', cls: 'mk-h3' },
  { name: 'Heading 4', size: '20 pt', cls: 'mk-h4' },
];
const BODY_STYLES = [
  { name: 'Body Primary', size: '16 pt', cls: 'mk-body' },
  { name: 'Body Secondary', size: '14 pt', cls: 'mk-body-2' },
  { name: 'Banner', size: '12 pt', cls: 'mk-caption' },
];

/** Swatches from the Figma board; each hex label matches the colour it shows. */
const COLOUR_GROUPS: { name: string; swatches: { hex: string; label: string; fill: string; border?: boolean }[] }[] = [
  { name: 'Primary', swatches: [{ hex: '#5B4FE0', label: 'Accent', fill: '#5b4fe0' }, { hex: '#14181F', label: 'Ink', fill: '#14181f' }] },
  {
    name: 'Secondary',
    swatches: [
      { hex: '#EEEDFD', label: 'Accent tint', fill: '#eeedfd', border: true },
      { hex: '#F6F5FC', label: 'Surface', fill: '#f6f5fc', border: true },
      { hex: '#FFFFFF', label: 'White', fill: '#ffffff', border: true },
    ],
  },
  { name: 'Status', swatches: [{ hex: '#E7F6EE', label: 'Positive', fill: '#e7f6ee', border: true }, { hex: '#FDF3E1', label: 'Warning', fill: '#fdf3e1', border: true }] },
  {
    name: 'Progress bar',
    swatches: [
      { hex: '#5B4FE0', label: 'On track', fill: '#5b4fe0' },
      { hex: '#B7791F', label: 'Behind', fill: '#b7791f' },
      { hex: '#EEEDFD', label: 'Track', fill: '#eeedfd', border: true },
      { hex: '#1E8E5A', label: 'Complete', fill: '#1e8e5a' },
    ],
  },
  {
    name: 'Typography',
    swatches: [
      { hex: '#14181F', label: 'Primary text', fill: '#14181f' },
      { hex: '#5B6472', label: 'Secondary text', fill: '#5b6472' },
      { hex: '#9AA2AE', label: 'Tertiary text', fill: '#9aa2ae' },
    ],
  },
];

/** Wireframes (Figma, 2x) beside live captures of the finished pages (1440 x 1000 at 2x); the wireframe shows from the top. */
const WIREFRAMES: { title: string; note: string; lofi: Shot; final: Shot }[] = [
  {
    title: 'Home',
    note: 'Header stats became a campaign progress bar and a live Top Performer, and three columns became two-up rows.',
    lofi: shot('lofi-home'),
    final: shot('final-home'),
  },
  {
    title: 'Planner',
    note: 'The milestone countdown became Next up, and the calendar grew into the main view beside Funds and Events.',
    lofi: shot('lofi-planner'),
    final: shot('final-planner'),
  },
  {
    title: 'Analytics',
    note: 'The overview panel and stacked activity chart carried through, with a colour legend and filters added after testing.',
    lofi: shot('lofi-analytics'),
    final: shot('final-analytics'),
  },
  {
    title: 'Connect',
    note: 'A long list of platforms was cut to the ones indie teams use, with connected apps listed first.',
    lofi: shot('lofi-connect'),
    final: shot('final-connect'),
  },
];
/** The pages are 1440 wide at 2x: "Actual size" in the full-size view shows them at 1440. */
const WF_WIDTH = 1440;

const LIMITATIONS = [
  { title: 'Mock data, not live platforms', body: 'Metrics use mock data modelled on touchpoint trends from Jared J. Tan’s Cult of the Lamb GDC talk, not live Steamworks, Discord, YouTube and TikTok connections or UTM links.' },
  { title: 'One session, not a real campaign', body: 'Aggro’s value comes from watching your own campaign build over weeks. A single session with mock data couldn’t test that feedback loop in depth.' },
  { title: 'No pitch-ready reports yet', body: 'Results stay in the dashboard. There’s no one-page summary yet that teams like Daniel’s could send to publishers and funds.' },
];

const CHANGES = [
  { n: '01', title: 'Scope → organic marketing', body: 'New indie productions rely heavily on organic marketing to earn further funding, so we focused there.' },
  { n: '02', title: 'Onboarding expanded', body: 'Setup for project creation, project management and admin was built out.' },
  { n: '03', title: 'Simpler content', body: 'The dashboard was simplified to reduce overload and explain what each section means.' },
];

const TEST_STATS = [
  { n: '6', title: 'Participants', body: '3 from games (developers, a studio director, biz dev), 2 B2B product designers, 1 business student.' },
  { n: '4 + 2', title: 'Online + in person', body: 'Recorded with permission, with notes and transcripts for internal use.' },
  { n: '3', title: 'Prototypes', body: '1 Figma prototype and 2 web-based versions of Aggro.' },
  { n: '4', title: 'Session parts', body: 'Background, onboarding tasks, general app use, then feedback.' },
];

type Severity = 'High' | 'Medium' | 'Low';

const SAW: { title: string; body: string; severity: Severity; seen: string; img: Shot; alt: string; crop?: Crop; tall: boolean }[] = [
  { title: 'Funds and events were hard to find', body: 'Adding them was “out of the way” at the bottom, and bookmarking a fund did nothing.', severity: 'High', seen: '3 of 6', img: tFunds, alt: 'The old Plan page with Upcoming Funds and Events at the bottom', tall: true },
  { title: 'Too much on first view', body: 'Screens felt cluttered, so the main insight about which touchpoints drive conversions got buried.', severity: 'High', seen: '4 of 6', img: earlyHome, alt: 'The early Home page', crop: { w: '100.07%', h: '100.92%', left: '-0.03%' }, tall: true },
];

const ISSUES: { issue: string; seen: string; severity: Severity; response: string }[] = [
  { issue: 'Goals and milestones failed to save', seen: '5 of 6', severity: 'High', response: 'They saved, but fell outside the default date filter. Default range changed; onboarding goal bug fixed.' },
  { issue: 'Inconsistent error feedback', seen: '5 of 6', severity: 'High', response: 'One inline error style that explains what to fix, used on every form.' },
  { issue: '“Touchpoint” wasn’t understood', seen: '3 of 6', severity: 'High', response: 'Added a legend to the graph and cleaned up the copy across the app.' },
  { issue: 'Goals and milestones read as the same', seen: '3 of 6', severity: 'High', response: 'Goals become measurable targets; milestones become scheduled activities linked to them.' },
  { issue: 'No per-app breakdowns or data transparency', seen: '3 of 6', severity: 'Medium', response: 'Separate key metrics, conversion and touchpoint performance; explain how figures are calculated.' },
  { issue: 'The calendar didn’t act like one', seen: '3 of 6', severity: 'Medium', response: 'Click a day to add a goal, event or fund there, and hover a day to preview what’s scheduled.' },
  { issue: '“All videos” vs “Selected videos” confused people', seen: '2 of 6', severity: 'Medium', response: 'A short description of which content is tracked.' },
  { issue: 'Connection status was unclear', seen: '2 of 6', severity: 'Medium', response: 'A setup checklist shows what’s done (N of 3), and setup only finishes once a platform is connected.' },
  { issue: 'Duplicate “New game” button, no project image overlay', seen: '2 of 6', severity: 'Low', response: 'Extra button removed and image overlay added.' },
];

const RESULTS: { title: string; body: string; img: Shot; alt: string; crop?: Crop }[] = [
  { title: 'Events & funds replace milestones', body: 'Milestones felt like goals with an event or fund attached, so events and funds now have their own place.', img: featureFind, alt: 'Find Events & Funds', crop: { h: '110.62%', top: '-5.31%' } },
  { title: 'Click a day to add', body: 'The calendar now opens an add menu for goals, events and funds right on the selected day.', img: plannerAdd, alt: 'The Planner add menu on a selected day' },
  { title: 'A calmer Home', body: 'Home focuses on the campaign, key numbers, goals and upcoming events & funds.', img: homeDashboard, alt: 'The final Home page' },
];

/** Wraps a screenshot so a click opens it full size. */
function Zoom({ label, onOpen, children }: { label: string; onOpen: () => void; children: ReactNode }) {
  return (
    <button type="button" className="mk-zoom" onClick={onOpen} aria-label={`View ${label} full size`}>
      {children}
      <span className="mk-zoom__hint mk-caption" aria-hidden>
        View full size
      </span>
    </button>
  );
}

function Pill({ severity }: { severity: Severity }) {
  return <span className={`mk-sev mk-sev--${severity.toLowerCase()} mk-caption`}>{severity}</span>;
}

function StageHeading({ title, intro, children }: { title: string; intro: string; children?: ReactNode }) {
  return (
    <div className="mk-stage-heading">
      <h2 className="mk-h2">{title}</h2>
      <p className="mk-lead">{intro}</p>
      {children}
    </div>
  );
}

/** Figma "Process page · Colour" (46:446). */
export function ProcessPage() {
  const tryDemo = useTryDemo();
  const [zoomed, setZoomed] = useState<LightboxItem | null>(null);
  const [wfIndex, setWfIndex] = useState(0);
  const wfTabs = useRef<(HTMLButtonElement | null)[]>([]);
  const wf = WIREFRAMES[wfIndex];
  const onWfKey = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (wfIndex + step + WIREFRAMES.length) % WIREFRAMES.length;
    setWfIndex(next);
    wfTabs.current[next]?.focus();
  };
  useEffect(() => {
    document.title = 'Our process · Aggro';
    // The app pages don't set their own title, so hand back the app's one when leaving.
    return () => {
      document.title = APP_TITLE;
    };
  }, []);

  return (
    <>
      <div className="mk-process">
        <section className="mk-surface mk-p-hero">
          <h1 className="mk-display">How we designed Aggro.</h1>
          <p className="mk-lead">
            Research, concept work, prototyping and testing, from a broad look at game developers in B.C. to a working marketing dashboard for indie teams.
          </p>
          <div className="mk-evolution">
            {EVOLUTION.map((e) => (
              <figure key={e.n} className="mk-evolution__stage">
                <ShotFrame img={e.img} slot={[285, 345]} crop={e.crop} className="mk-evolution__thumb" />
                <figcaption>
                  <span className="mk-caption">{e.n}</span>
                  <span>{e.label}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mk-p-meta">
            <div className="mk-p-meta__item">
              <p className="mk-caption mk-p-meta__label">TEAM</p>
              <p className="mk-body-m">Team TSN+B</p>
              <div className="mk-p-meta__names mk-body-2">
                {[['Steven Chan', 'Timothy Zhang', 'Ben Nichiporik'], ['Nina Vo', 'Nicholas Yokoyama']].map((col) => (
                  <span key={col[0]}>
                    {col.map((name) => (
                      <span key={name}>{name}</span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
            {META.map((m) => (
              <div key={m.label} className="mk-p-meta__item">
                <p className="mk-caption mk-p-meta__label">{m.label}</p>
                <p className="mk-body">
                  {m.lines[0]}
                  <br />
                  {m.lines[1]}
                </p>
              </div>
            ))}
          </div>
        </section>

        <ProcessSubNav />

        <div id="research" className="mk-anchor">
          <section className="mk-section mk-stage">
            <StageHeading
              title="Helping emerging game developers in B.C. go from learning to shipping."
              intro="We started broad, from students and hobbyists to indie teams and industry pros, with goals from finding work to shipping games."
            />
            <div className="mk-grid-4">
              {RESEARCH_STATS.map((s) => (
                <article key={s.title} className="mk-tile mk-tile--grey mk-stat">
                  <p className="mk-h1 mk-stat__n">{s.n}</p>
                  <h3 className="mk-h4">{s.title}</h3>
                  <p className="mk-body-2">{s.body}</p>
                </article>
              ))}
            </div>
            <div className="mk-group">
              <h3 className="mk-h4">The problems</h3>
              <div className="mk-problems">
                {PROBLEMS.map((p) => (
                  <p key={p} className="mk-tile mk-h4 mk-problem">
                    {p}
                  </p>
                ))}
              </div>
            </div>
            <h3 className="mk-h4">Three early directions</h3>
            <div className="mk-grid-3">
              {DIRECTIONS.map((d) => (
                <article key={d.title} className="mk-tile mk-concept">
                  <h4 className="mk-h4">{d.title}</h4>
                  <p className="mk-body">{d.body}</p>
                  <p className="mk-body-2 mk-concept__for">{d.for}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="mk-section mk-surface mk-direction">
            <div className="mk-direction__left">
              <h2 className="mk-h2">Direction</h2>
              <p className="mk-h4">Indie developers already do their own marketing, but have no way to see what’s working. That became Aggro.</p>
            </div>
          </section>
        </div>

        <div id="concept" className="mk-anchor">
          <section className="mk-section mk-stage">
            <StageHeading
              title="A unified marketing timeline for game developers."
              intro="Interviews and industry talks showed one clear pattern: indie teams handle marketing and business work on top of making the game."
            >
              <div className="mk-sources">
                <span className="mk-sources__label">Sources</span>
                {SOURCES.map((s) => (
                  <span key={s} className="mk-pill mk-body-2">
                    {s}
                  </span>
                ))}
              </div>
            </StageHeading>
            <div className="mk-pitch">
              <p className="mk-eyebrow">Elevator pitch</p>
              <p className="mk-pitch__text">
                Aggro is a marketing planning and tracking tool for solo and indie developers. They market their games everywhere but can’t tell what’s working. Aggro puts their marketing on the same timeline as their development milestones and audience growth, so they can see which efforts pay off and where to focus next.
              </p>
            </div>
            <h3 className="mk-h3 mk-ink">What we found</h3>
            <div className="mk-grid-4">
              {FINDINGS.map((f) => (
                <article key={f.title} className="mk-tile mk-tile--raised mk-finding">
                  <h4 className="mk-h4">{f.title}</h4>
                  <p className="mk-body-2">{f.body}</p>
                </article>
              ))}
            </div>
            <div className="mk-competitive">
              <ShotFrame img={competitor} slot={[602, 722]} alt="Hootsuite’s publishing calendar and analytics" className="mk-competitive__shot" />
              <div className="mk-competitive__copy">
                <p className="mk-eyebrow">Competitive analysis</p>
                <h3 className="mk-h3">Existing tools are siloed.</h3>
                <p className="mk-body">
                  Tools like Hootsuite handle publishing, campaign management and tracking across social platforms, but struggle to show how one touchpoint performs across different conversion points. Others, like HowToMarketAGame (wishlists) and Firstlook.gg (playtesting), each cover a single slice.
                </p>
              </div>
            </div>
          </section>

          <section className="mk-hmw">
            <h2 className="mk-h2">Design opportunity</h2>
            <p className="mk-h3">
              How might we help devs and studios in B.C. unify fragmented marketing analytics into a single dashboard, so they can identify which touchpoints best serve each conversion point, build an audience and demonstrate market interest for funding and publishing?
            </p>
          </section>
        </div>

        <div id="personas" className="mk-anchor">
          <section className="mk-section mk-stage">
            <h2 className="mk-h2">Two people, one problem.</h2>
            <div className="mk-personas">
              {PERSONAS.map((p) => (
                <article key={p.name} className="mk-persona">
                  <div className="mk-persona__top">
                    <span className="mk-persona__photo">
                      <img src={placeholderIcon} alt="" width={28} height={28} />
                    </span>
                    <span className="mk-persona__name">
                      <span className="mk-h3">{p.name}</span>
                      <span className="mk-body-2">{p.meta}</span>
                    </span>
                  </div>
                  <p className="mk-h4 mk-persona__quote">{p.quote}</p>
                  <p className="mk-body">{p.bio}</p>
                  <div className="mk-persona__lists">
                    <div>
                      <p className="mk-caption mk-persona__label mk-persona__label--goals">GOALS</p>
                      <ul className="mk-dots mk-dots--goals">
                        {p.goals.map((g) => (
                          <li key={g}>{g}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mk-caption mk-persona__label mk-persona__label--pains">PAIN POINTS</p>
                      <ul className="mk-dots mk-dots--pains">
                        {p.pains.map((g) => (
                          <li key={g}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="mk-section mk-surface mk-stage">
            <h2 className="mk-h2">One journey, two lanes.</h2>
            <div className="mk-journey" role="table" aria-label="Maya’s journey and what Aggro handles">
              <div className="mk-journey__row mk-journey__row--head" role="row">
                <span className="mk-journey__lane" role="columnheader" />
                {JOURNEY.map((j, i) => (
                  <span key={j.step} className="mk-journey__step" role="columnheader">
                    <span className="mk-journey__num">{i + 1}</span>
                    <span className="mk-h4">{j.step}</span>
                  </span>
                ))}
              </div>
              <div className="mk-journey__row mk-journey__row--thinks" role="row">
                <span className="mk-journey__lane" role="rowheader">
                  <span className="mk-h4">Maya thinks</span>
                  <span className="mk-body-2">Her goals and worries</span>
                </span>
                {JOURNEY.map((j) => (
                  <span key={j.step} className="mk-journey__cell" role="cell">
                    <span className="mk-h4">{j.quote}</span>
                    <span className="mk-body-2">{j.note}</span>
                  </span>
                ))}
              </div>
              <div className="mk-journey__row mk-journey__row--handles" role="row">
                <span className="mk-journey__lane" role="rowheader">
                  <span className="mk-h4">Aggro handles</span>
                  <span className="mk-body-2">What the app does</span>
                </span>
                {JOURNEY.map((j) => (
                  <span key={j.step} className="mk-journey__chips" role="cell">
                    {j.handles.map((h) => (
                      <span key={h} className="mk-journey__chip">
                        {h}
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>

        <section id="prototyping" className="mk-section mk-surface mk-stage mk-stage--proto mk-anchor">
          <StageHeading
            title="From flows to a clickable dashboard."
            intro="We mapped the information architecture, set up a shared style guide and built every screen from the same components."
          />
          <div className="mk-group mk-group--tight">
            <h3 className="mk-h3 mk-ink">Website architecture</h3>
            <p className="mk-body-2 mk-c2">
              How the finished app is organized, from picking a game to the sections on each page.
            </p>
          </div>
          <div className="mk-sitemap">
            <Sitemap />
          </div>
          <h3 className="mk-h3 mk-ink">From wireframe to final screen</h3>
          <div className="mk-wf">
            <div className="mk-wf__tabs" role="tablist" aria-label="Wireframe and final screen" onKeyDown={onWfKey}>
              {WIREFRAMES.map((w, i) => (
                <button
                  key={w.title}
                  ref={(el) => {
                    wfTabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`mk-wf-tab-${i}`}
                  aria-selected={wfIndex === i}
                  aria-controls="mk-wf-panel"
                  tabIndex={wfIndex === i ? 0 : -1}
                  className={wfIndex === i ? 'is-active' : undefined}
                  onClick={() => setWfIndex(i)}
                >
                  {w.title}
                </button>
              ))}
            </div>
            <div className="mk-wf__panel" id="mk-wf-panel" role="tabpanel" aria-labelledby={`mk-wf-tab-${wfIndex}`}>
              <p className="mk-body">{wf.note}</p>
              <div className="mk-wf__pair">
                <figure className="mk-wf__fig">
                  <figcaption className="mk-caption mk-c3">Wireframe</figcaption>
                  <Zoom label={`${wf.title} wireframe`} onOpen={() => setZoomed({ img: wf.lofi, alt: `${wf.title} wireframe`, title: `${wf.title} wireframe`, width: WF_WIDTH })}>
                    <ShotFrame key={`lofi-${wf.title}`} img={wf.lofi} slot={[588, 708]} alt={`${wf.title} wireframe`} className="mk-wf__shot" />
                  </Zoom>
                </figure>
                <figure className="mk-wf__fig">
                  <figcaption className="mk-caption mk-accent">Final</figcaption>
                  <Zoom label={`final ${wf.title} page`} onOpen={() => setZoomed({ img: wf.final, alt: `The final ${wf.title} page`, title: `${wf.title} final screen`, width: WF_WIDTH })}>
                    <ShotFrame key={`final-${wf.title}`} img={wf.final} slot={[588, 708]} alt={`The final ${wf.title} page`} className="mk-wf__shot" />
                  </Zoom>
                </figure>
              </div>
            </div>
          </div>
          <h3 className="mk-h3 mk-ink">Style guide</h3>
          <div className="mk-guide">
            <article className="mk-board">
              <div className="mk-board__head">
                <h4 className="mk-h4">Typography</h4>
                <p className="mk-body-2">Poppins for headings, DM Sans for body text.</p>
              </div>
              <div className="mk-type">
                <div className="mk-type__col">
                  <div className="mk-type__specimen">
                    <span className="mk-h1">Aa</span>
                    <span className="mk-type__name">
                      <span className="mk-h3 mk-ink">Poppins</span>
                      <span className="mk-type__glyphs">
                        ABCDEFGHIJKLMNOPQRSTUVWXYZ
                        <br />
                        abcdefghijklmnopqrstuvwxyz 0123456789
                      </span>
                    </span>
                  </div>
                  <hr />
                  {HEADINGS.map((h) => (
                    <div key={h.name} className="mk-type__row">
                      <span className={`${h.cls} mk-ink`}>{h.name}</span>
                      <span className="mk-body-2 mk-c3">{h.size}</span>
                    </div>
                  ))}
                </div>
                <div className="mk-type__col">
                  <p className="mk-caption mk-accent">Body</p>
                  <div className="mk-type__specimen mk-type__specimen--body">
                    <span className="mk-body-m mk-ink">Aa</span>
                    <span className="mk-type__name">
                      <span className="mk-body-m mk-ink">DM Sans</span>
                      <span className="mk-body-2">
                        ABCDEFGHIJKLMNOPQRSTUVWXYZ
                        <br />
                        abcdefghijklmnopqrstuvwxyz 0123456789
                      </span>
                    </span>
                  </div>
                  <hr />
                  {BODY_STYLES.map((b) => (
                    <div key={b.name} className="mk-type__row">
                      <span className={`${b.cls} mk-ink`}>{b.name}</span>
                      <span className="mk-body-2 mk-c3">{b.size}</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article className="mk-board">
              <div className="mk-board__head">
                <h4 className="mk-h4">Colour</h4>
                <p className="mk-body-2">One purple accent for actions and highlights, a dark ink for text, and status colours kept for progress and badges.</p>
              </div>
              <div className="mk-colours">
                {COLOUR_GROUPS.map((g) => (
                  <div key={g.name} className="mk-colours__group">
                    <p className="mk-caption mk-accent">{g.name}</p>
                    <div className="mk-colours__swatches">
                      {g.swatches.map((s) => (
                        <div key={s.label} className="mk-swatch">
                          <span className={`mk-swatch__chip${s.border ? ' mk-swatch__chip--border' : ''}`} style={{ background: s.fill }} />
                          <span className="mk-swatch__hex">{s.hex}</span>
                          <span className="mk-caption">{s.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>

        <section id="interactive-prototype" className="mk-section mk-stage mk-anchor">
          <div className="mk-proto">
            <StageHeading
              title="Narrowing the scope and building it for real."
              intro="Aggro became one web dashboard for marketing activity, conversions and key dates, so developers can see what works as goals change."
            >
              <div className="mk-actions">
                <button type="button" className="mk-btn mk-btn--primary" onClick={tryDemo}>
                  Try live demo
                </button>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="mk-btn mk-btn--outline">
                  View the code on GitHub
                </a>
              </div>
            </StageHeading>
            <button type="button" className="mk-browser" onClick={tryDemo} aria-label="Try live demo">
              <div className="mk-browser__bar" aria-hidden>
                <span className="mk-browser__dots">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="mk-browser__url">fallenfour-png.github.io/IAT334_Aggro_Final_Project</span>
              </div>
              <img
                src={liveAnalytics.src}
                srcSet={liveAnalytics.srcSet}
                sizes={sizes(667, 807)}
                alt="The live Aggro web app on the Analytics page, with the Overview panel open"
                className="mk-browser__shot"
              />
              <span className="mk-zoom__hint mk-caption" aria-hidden>
                Try live demo
              </span>
            </button>
          </div>
          <div className="mk-grid-3">
            {CHANGES.map((c) => (
              <article key={c.n} className="mk-tile mk-change">
                <p className="mk-h3 mk-accent">{c.n}</p>
                <h3 className="mk-h4">{c.title}</h3>
                <p className="mk-body-2">{c.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="testing" className="mk-section mk-surface mk-stage mk-stage--testing mk-anchor">
          <StageHeading
            title="Six sessions, one long list of fixes."
            intro="Participants thought aloud through onboarding and everyday tasks in our web prototype, with Figma A/B tests for specific features."
          />
          <div className="mk-grid-4">
            {TEST_STATS.map((s) => (
              <article key={s.title} className="mk-tile mk-tile--white mk-stat">
                <p className="mk-h2 mk-stat__n">{s.n}</p>
                <h3 className="mk-h4">{s.title}</h3>
                <p className="mk-body-2">{s.body}</p>
              </article>
            ))}
          </div>
          <h3 className="mk-h3 mk-ink">What we saw</h3>
          <div className="mk-saw">
            {SAW.map((f) => (
              <figure key={f.title} className="mk-saw__fig">
                <ShotFrame img={f.img} slot={[584, 704]} alt={f.alt} crop={f.crop} className={`mk-saw__shot${f.tall ? ' mk-saw__shot--tall' : ''}`} />
                <figcaption>
                  <span className="mk-saw__tags">
                    <Pill severity={f.severity} />
                    <span className="mk-seen mk-caption">{f.seen}</span>
                  </span>
                  <span className="mk-h4">{f.title}</span>
                  <span className="mk-body">{f.body}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <h3 className="mk-h3 mk-ink">More issues and what we did</h3>
          <div className="mk-issues" role="table" aria-label="More issues and what we did">
            <div className="mk-issues__row mk-issues__row--head mk-caption" role="row">
              <span role="columnheader">Issue</span>
              <span role="columnheader">Seen by</span>
              <span role="columnheader">Severity</span>
              <span role="columnheader">Response</span>
            </div>
            {ISSUES.map((r) => (
              <div key={r.issue} className="mk-issues__row" role="row">
                <span className="mk-body-m mk-ink" role="cell">
                  {r.issue}
                </span>
                <span className="mk-body" role="cell">
                  {r.seen}
                </span>
                <span role="cell">
                  <Pill severity={r.severity} />
                </span>
                <span className="mk-body" role="cell">
                  {r.response}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section id="results" className="mk-section mk-stage mk-anchor">
          <h2 className="mk-h2 mk-center">Key changes.</h2>
          <div className="mk-results">
            {RESULTS.map((r) => (
              <figure key={r.title} className="mk-result">
                <ShotFrame img={r.img} slot={[384, 464]} alt={r.alt} crop={r.crop} className="mk-result__shot" />
                <figcaption>
                  <span className="mk-h4">{r.title}</span>
                  <span className="mk-body-2">{r.body}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="limitations" className="mk-section mk-surface mk-stage mk-anchor">
          <h2 className="mk-h2">Limitations.</h2>
          <div className="mk-grid-3">
            {LIMITATIONS.map((n, i) => (
              <article key={n.title} className="mk-tile mk-tile--white mk-limit">
                <p className="mk-h3 mk-accent">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mk-h4">{n.title}</h3>
                <p className="mk-body-2">{n.body}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <Lightbox item={zoomed} onClose={() => setZoomed(null)} />
    </>
  );
}
