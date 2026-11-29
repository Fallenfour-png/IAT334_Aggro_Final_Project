import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { iconUrl } from '../../lib/icons';
import { useStore } from '../../state/store';

const ITEMS = [
  { to: '/', label: 'Home', icon: 'nav-home', end: true },
  { to: '/analytics', label: 'Analytics', icon: 'nav-analytics' },
  { to: '/plan', label: 'Planner', icon: 'nav-plan' },
  { to: '/connect', label: 'Connect', icon: 'nav-connect' },
  { to: '/settings', label: 'Settings', icon: 'nav-settings' },
];

function NavIcon({ icon, active }: { icon: string; active?: boolean }) {
  return (
    <span className="nav-item__icon">
      <img className="icon-default" src={iconUrl(icon)} width={20} height={20} alt="" />
      {active !== false && <img className="icon-active" src={iconUrl(`${icon}-active`)} width={20} height={20} alt="" />}
    </span>
  );
}

export function Sidebar() {
  const { state } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const newGameHome = state.project?.setupDone === false && pathname === '/';

  return (
    <aside className="sidebar">
      <button type="button" className="sidebar-project" title={state.project?.name} aria-label="Back to games" onClick={() => navigate('/games')}>
        AG
      </button>
      <nav className="sidebar-nav">
        {ITEMS.map((item) => newGameHome && item.to !== '/' && item.to !== '/connect' ? (
          <span key={item.to} className="nav-item is-muted" role="link" aria-disabled="true">
            <NavIcon icon={item.icon} active={false} />
            <span className="t-sub2">{item.label}</span>
          </span>
        ) : (
          <NavLink key={item.to} id={item.to === '/' ? 'sidebar-home' : undefined} to={item.to} end={item.end} className={({ isActive }) => `nav-item ${isActive ? 'is-selected' : ''}`}>
            <NavIcon icon={item.icon} />
            <span className="t-sub2">{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      {/* Log out returns to project selection (the Games screen). */}
      <button type="button" className="nav-item" onClick={() => navigate('/games')}>
        <NavIcon icon="nav-logout" />
        <span className="t-sub2">Log out</span>
      </button>
    </aside>
  );
}
