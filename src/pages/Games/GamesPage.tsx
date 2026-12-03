import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatShort } from '../../lib/dates';
import { Icon, iconUrl } from '../../lib/icons';
import { GameThumb } from '../../components/ui/GameCover';
import { accountOf, initials } from '../../state/selectors';
import type { Project } from '../../state/types';
import { AddGameFlow } from './AddGameFlow';
import { useStore } from '../../state/store';
import { MenuOption, Popover } from '../../components/ui/Menu';
import { StackedConfirm } from '../../components/ui/Dialog';
import { useClickOutside } from '../../lib/useClickOutside';
import { withoutGame } from '../../state/games';
import './games.css';
import { SEP } from '../../lib/meta';
import { useScrollLock } from '../../lib/useScrollLock';

const OWNERSHIP = ['Owned by Me', 'Shared with Me', 'All games'] as const;

/** Figma "setup home": the start of onboarding (Settings → Games → New Game opens it with the wizard). */
export function GamesPage() {
  const { state, switchGame, update } = useStore();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const adding = params.get('new') === '1';
  const [owner, setOwner] = useState<(typeof OWNERSHIP)[number]>('Owned by Me');
  const [contextMenu, setContextMenu] = useState<{ project: Project; x: number; y: number } | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useClickOutside(menuRef, !!contextMenu, () => setContextMenu(null));
  useEffect(() => {
    if (contextMenu) menuRef.current?.querySelector('button')?.focus();
  }, [contextMenu]);
  useScrollLock(!!deleting);
  useEffect(() => {
    if (!deleting) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDeleting(null);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [deleting]);
  const showOwned = owner !== 'Shared with Me';
  const account = accountOf(state);
  const games: { project: Project; index: number | null }[] = [
    ...(state.project ? [{ project: state.project, index: null }] : []),
    ...(state.otherGames ?? []).flatMap((w, i) => (w.project ? [{ project: w.project, index: i }] : [])),
  ];
  /** Opening another game swaps it in first, so every page shows that game. */
  const open = (index: number | null, to: string) => {
    if (index !== null) switchGame(index);
    navigate(to);
  };
  const startNew = () => setParams({ new: '1' });

  const links = [
    { label: 'Home', to: '/home' },
    { label: 'Planner', to: '/plan' },
    { label: 'Analytics', to: '/analytics' },
    { label: 'Connect', to: '/connect' },
  ];

  return (
    <div className="games-screen">
      <header className="topbar topbar--plain">
        {/* Same wordmark as the product site */}
        <p className="games-logo">
          aggro<span>.</span>
        </p>
        <div className="topbar-actions">
          <span className="bell no-unread">
            <img src={iconUrl('topbar-notifications')} alt="" />
          </span>
          <Popover
            menuClassName="menu menu--list avatar-menu"
            trigger={({ open, toggle }) => (
              <button type="button" className="avatar" aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
                {account.avatar ? <img className="avatar__img" src={account.avatar} alt="" /> : initials(account.username)}
              </button>
            )}
          >
            {(close) => (
              <>
                <button type="button" className="menu-option" role="menuitem" onClick={() => {
                  close();
                  navigate('/');
                }}>
                  <span className="t-btn">View product</span>
                </button>
                <button type="button" className="menu-option" role="menuitem" onClick={() => {
                  close();
                  navigate('/');
                }}>
                  <span className="t-btn">Log out</span>
                </button>
              </>
            )}
          </Popover>
        </div>
      </header>

      <section className="games-hero">
        <div className="games-container games-hero__inner">
          <div className="games-hero__text">
            <h1 className="t-h2" style={{ color: '#000' }}>
              Games
            </h1>
            <p className="games-hero__sub c-2">Manage your games or add a new one.</p>
          </div>
        </div>
      </section>

      <section className="games-list">
        <div className="games-container">
          <div className="games-list__head">
            <h2 className="t-h4 c-2">Recent Games</h2>
            <Popover
              menuClassName="menu menu--list games-owner-menu"
              trigger={({ open, toggle }) => (
                <button type="button" className="btn btn--outline date-filter" aria-expanded={open} onClick={toggle}>
                  <span className="t-btn">{owner}</span>
                  <Icon name="filter-chevron" size={18} tint />
                </button>
              )}
            >
              {(close) =>
                OWNERSHIP.map((o) => (
                  <MenuOption
                    key={o}
                    label={o}
                    selected={owner === o}
                    onSelect={() => {
                      setOwner(o);
                      close();
                    }}
                  />
                ))
              }
            </Popover>
          </div>

          <div className={`games-grid${!showOwned ? ' games-grid--empty' : ''}`}>
            {showOwned &&
              games.map(({ project, index }) => (
                <article
                  key={`${project.name}-${index ?? 'current'}`}
                  className="game-card"
                  onContextMenu={(event) => {
                    event.preventDefault();
                    setContextMenu({ project, x: Math.max(8, Math.min(event.clientX, window.innerWidth - 196)), y: Math.max(8, Math.min(event.clientY, window.innerHeight - 76)) });
                  }}
                >
                  <button type="button" className="game-card__head" onClick={() => open(index, '/home')}>
                    <GameThumb project={project} size={[91, 90]} />
                    <span className="game-card__title">
                      <span className="game-card__name">{project.name}</span>
                      <span className="t-body pre game-card__launch">{`Launch${SEP}${formatShort(project.launch)}`}</span>
                    </span>
                  </button>
                  <div className="game-card__links">
                    {links.map((l) => (
                      <button key={l.label} type="button" className="game-card__link t-btn" onClick={() => open(index, l.to)}>
                        {l.label}
                        <Icon name="arrow-right-18-white" size={18} />
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            {!showOwned && (
              <div className="games-none">
                <h3 className="t-h4 c-2">No shared games yet</h3>
                <p className="t-body-2 c-2">Games shared with you will appear here.</p>
                <button type="button" className="btn btn--link t-btn" onClick={startNew}>
                  New Game
                  <Icon name="arrow-right-18" size={18} tint />
                </button>
              </div>
            )}
            {showOwned && <button type="button" className="add-game" onClick={startNew} aria-label="Add a game">
              <span className="add-game__inner">
                <span className="add-game__title">+ Add a game</span>
                <span className="add-game__sub c-3">Create a dashboard for a new game here</span>
                <span className="btn btn--link t-btn">
                  New Game
                  <Icon name="arrow-right-18" size={18} tint />
                </span>
              </span>
            </button>}
          </div>
        </div>
      </section>

      {contextMenu && (
        <div ref={menuRef} className="menu menu--list games-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} role="menu" aria-label={`${contextMenu.project.name} options`}>
          <button type="button" className="menu-option t-btn games-delete-option" role="menuitem" onClick={() => {
            setDeleting(contextMenu.project);
            setContextMenu(null);
          }}>
            <Icon name="delete-outline" size={20} tint />
            Remove game
          </button>
        </div>
      )}
      {deleting && createPortal(
        <div className="games-delete-confirm">
        <StackedConfirm
          tone="danger"
          title={`Remove ${deleting.name}?`}
          body="Its goals, events, funds, touchpoints and connections will be removed."
          cancelLabel="Cancel"
          confirmLabel="Remove game"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            update((s) => {
              if (s.project === deleting) return withoutGame(s, null);
              const index = (s.otherGames ?? []).findIndex((w) => w.project === deleting);
              return index < 0 ? s : withoutGame(s, index);
            }, 'Game deleted');
            setDeleting(null);
          }}
        />
        </div>,
        document.body,
      )}
      {adding && (
        <AddGameFlow
          onClose={() => setParams({})}
          onOpen={() => navigate('/home')}
        />
      )}
    </div>
  );
}
