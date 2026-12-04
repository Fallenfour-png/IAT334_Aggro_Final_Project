import arrow from '../../assets/marketing/sitemap-arrow.svg';

/** Figma "Sitemap" (46:791) layout, updated to the finished app's pages and sections. */
const SECTIONS = [
  { title: 'Home', pages: ['Game header', 'Key metrics', 'Goals', 'Events & Funds', 'Conversion points', 'Activity feed'] },
  { title: 'Analytics', pages: ['Overview', 'Insights', 'Key metrics', 'Performance rankings', 'Conversion points', 'Touchpoint channels'] },
  { title: 'Planner', pages: ['Next up', 'Goal progress', 'Calendar', 'Funds', 'Events', 'Goals', 'Activity feed'] },
  { title: 'Connect', pages: ['Connections', 'Recommended', 'More connections'] },
  { title: 'Settings', pages: ['Account', 'Games', 'Notifications'] },
];

const Arrow = () => <img src={arrow} alt="" width={32} height={12} className="mk-sm__arrow" />;

export function Sitemap() {
  return (
    <div className="mk-sm" role="img" aria-label="Site map: App start leads to the Games page (your games or add a game), then the Dashboard with Home, Analytics, Planner, Connect and Settings">
      <div className="mk-sm__entry" aria-hidden>
        <span className="mk-sm__node mk-sm__node--dark">App start</span>
        <Arrow />
        <span className="mk-sm__node mk-sm__node--tint">Games</span>
        <span className="mk-sm__arrows">
          <Arrow />
          <Arrow />
        </span>
        <span className="mk-sm__options">
          <span className="mk-sm__page">Your games</span>
          <span className="mk-sm__page">Add a game</span>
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
