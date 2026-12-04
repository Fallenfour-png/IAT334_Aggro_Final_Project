import { useEffect } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useTryDemo } from './useTryDemo';
import './product.css';

/** Tab title for the app (index.html); product pages set their own and restore this on leave. */
export const APP_TITLE = 'Aggro';

export const GITHUB_URL = 'https://github.com/Fallenfour-png/IAT334_Aggro_Final_Project';

const TEAM = [
  ['Steven Chan', 'Timothy Zhang', 'Nina Vo'],
  ['Ben Nichiporik', 'Nicholas Yokoyama'],
];

/** The marketing site (Figma "Finalized mockups"): shared nav and footer around each page. */
export function ProductLayout() {
  const tryDemo = useTryDemo();

  // The dashboard keeps a 1280px minimum width on <body>; the marketing pages reflow instead.
  useEffect(() => {
    document.body.classList.add('mk-body');
    return () => document.body.classList.remove('mk-body');
  }, []);

  return (
    <div className="mk-site">
      <header className="mk-nav">
        <Link to="/" className="mk-logo" aria-label="Aggro home">
          aggro<span>.</span>
        </Link>
        <nav className="mk-nav__links" aria-label="Main">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/how-it-works">How it works</NavLink>
          <NavLink to="/process">Our process</NavLink>
          <NavLink to="/team">Our team</NavLink>
        </nav>
        <div className="mk-nav__actions">
          <button type="button" className="mk-btn mk-btn--primary" onClick={tryDemo}>
            Try live demo
          </button>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="mk-footer">
        <div className="mk-footer__brand">
          <Link to="/" className="mk-logo">
            aggro<span>.</span>
          </Link>
          <p>An IAT 334 project, Simon Fraser University, 2026.</p>
        </div>
        <div className="mk-footer__team">
          <p className="mk-footer__title">Team</p>
          {TEAM.map((row) => (
            <div key={row[0]} className="mk-footer__names">
              {row.map((name) => (
                <span key={name}>{name}</span>
              ))}
            </div>
          ))}
        </div>
        <div className="mk-footer__links">
          <div className="mk-footer__col">
            <p className="mk-footer__title">Product</p>
            <Link to="/#features">Features</Link>
            <Link to="/how-it-works">How it works</Link>
            <button type="button" onClick={tryDemo}>
              Live demo
            </button>
          </div>
          <div className="mk-footer__col">
            <p className="mk-footer__title">Project</p>
            <Link to="/process">Our process</Link>
            <Link to="/team">Our team</Link>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
