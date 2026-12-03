import type { AppState, Notification } from './types';

/** What a bell notification opens: an overlay on Home, or a page (optionally at a section). */
export type NoticeOpen = { kind: 'touchpoint'; id: string } | { kind: 'goal'; id: string } | { kind: 'opp'; opp: { kind: 'event' | 'fund'; id: string } };
export type NoticeTarget = { open: NoticeOpen } | { path: string };

const norm = (s: string) => s.toLowerCase().replace(/[“”"’']/g, '').replace(/\s+/g, ' ').trim();

/**
 * Notifications only store their text, so this finds what they're about:
 * the touchpoint, event, fund or goal they name, otherwise the page for that kind of notice.
 */
export function notificationTarget(state: AppState, n: Notification): NoticeTarget {
  const title = norm(n.title);
  const names = (s: string) => norm(s).length > 3 && title.includes(norm(s));
  // "Secure 3 press features is Behind" names its goal by the start of the title.
  const head = title.split(' is ')[0];
  const goal = state.goals.find((g) => names(g.title) || (head.length >= 12 && norm(g.title).startsWith(head)));
  const event = state.events.find((e) => names(e.name));
  const fund = state.funds.find((f) => names(f.title) || names(f.name));
  const touchpoint = state.touchpoints.find((t) => names(t.title));

  switch (n.icon) {
    case 'Shorts': {
      const tp = touchpoint ?? state.touchpoints.find((t) => t.kind === 'Short-form');
      return tp ? { open: { kind: 'touchpoint', id: tp.id } } : { path: '/plan#activity-feed' };
    }
    case 'Event':
      if (event) return { open: { kind: 'opp', opp: { kind: 'event', id: event.id } } };
      if (fund) return { open: { kind: 'opp', opp: { kind: 'fund', id: fund.id } } };
      return /was created/.test(title) ? { path: '/games' } : { path: '/plan#events-funds' };
    case 'News':
      if (goal) return { open: { kind: 'goal', id: goal.id } };
      return touchpoint ? { open: { kind: 'touchpoint', id: touchpoint.id } } : { path: '/home' };
    case 'Storefront':
      return /connect/.test(title) ? { path: '/connect' } : { path: '/analytics' };
  }
}
