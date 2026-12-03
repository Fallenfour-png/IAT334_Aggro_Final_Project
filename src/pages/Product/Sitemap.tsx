import arrow from '../../assets/marketing/sitemap-arrow.svg';

/** Figma "Sitemap" (46:791), copied as drawn (it shows the IA from the prototyping stage). */
const SECTIONS = [
  { title: 'Home', pages: ['Project details', 'Key metrics', 'Goals', 'Touchpoint updates', 'Conversion points', 'Upcoming milestones'] },
  { title: 'Analytics', pages: ['Overview', 'Insights', 'Box graph', 'Key metrics', 'User traffic', 'Touchpoints', 'Conversion points'] },
  { title: 'Planning', pages: ['Upcoming milestone', 'Calendar', 'Saved funds, events', 'List of milestones', 'List of touchpoints', 'Upcoming funds', 'Upcoming events'] },
  { title: 'Connected apps', pages: ['Add connection', 'Recommended', 'Connected apps'] },
  { title: 'Settings', pages: ['Account', 'Projects'] },
];

const Arrow = () => <img src={arrow} alt="" width={32} height={12} className="mk-sm__arrow" />;

export function Sitemap() {
  return (
    <div className="mk-sm" role="img" aria-label="Site map: App start leads to the Project page (existing or new project), then the Dashboard with Home, Analytics, Planning, Connected apps and Settings">
      <div className="mk-sm__entry" aria-hidden>
        <span className="mk-sm__node mk-sm__node--dark">App start</span>
        <Arrow />
        <span className="mk-sm__node mk-sm__node--tint">Project page</span>
        <span className="mk-sm__arrows">
          <Arrow />
          <Arrow />
        </span>
        <span className="mk-sm__options">
          <span className="mk-sm__page">Existing projects</span>
          <span className="mk-sm__page">Create new project</span>
        </span>
        <Arrow />
        <span className="mk-sm__node mk-sm__node--tint">Dashboard</span>
      </div>
      <div className="mk-sm__bus" aria-hidden>
        {SECTIONS.map((s) => (
          <span key={s.title} />
        ))}
      </div>
      <div className="mk-sm__sections" aria-hidden>
        {SECTIONS.map((s) => (
          <div key={s.title} className="mk-sm__section">
            <span className="mk-sm__node mk-sm__node--accent">{s.title}</span>
            <ul className="mk-sm__list">
              {s.pages.map((p) => (
                <li key={p} className="mk-sm__item">
                  <span className="mk-sm__page">{p}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
