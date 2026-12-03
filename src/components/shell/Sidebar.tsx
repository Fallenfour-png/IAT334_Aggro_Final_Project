import { NavLink, useNavigate } from 'react-router-dom';
import { iconUrl } from '../../lib/icons';
import { useStore } from '../../state/store';

const ITEMS = [
  { to: '/home', label: 'Home', icon: 'nav-home', end: true },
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

  return (
    <aside className="sidebar">
      <button type="button" className="sidebar-project" title={state.project?.name} aria-label="Back to games" onClick={() => navigate('/games')}>
        AG
      </button>
      <nav className="sidebar-nav">
        {ITEMS.map((item) => (
          <NavLink key={item.to} id={item.to === '/home' ? 'sidebar-home' : undefined} to={item.to} end={item.end} className={({ isActive }) => `nav-item ${isActive ? 'is-selected' : ''}`}>
            <NavIcon icon={item.icon} />
            <span className="t-sub2">{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      {/* Log out returns to the product site (user request, 2026-12-03). */}
      <button type="button" className="nav-item" onClick={() => navigate('/')}>
        <NavIcon icon="nav-logout" />
        <span className="t-sub2">Log out</span>
      </button>
    </aside>
  );
}
