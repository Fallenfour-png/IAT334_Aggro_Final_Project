import { DEMO_V2_DATES } from './demoDateUpdates';
import { demoState, EVENTS, FUNDS } from './seeds';
import type { AppState, Workspace } from './types';

/**
 * Demo dates are now days from today (seeds.ts). Saved data from before still has the old fixed dates, which
 * have started to pass. Once per workspace, every built-in demo date still on its old fixed value moves to
 * today's schedule; dates the user changed and everything the user added are kept as they are.
 */
export function withCurrentDemoSchedule(state: AppState): AppState {
  const demo = demoState();
  const templates: Workspace[] = [demo, ...(demo.otherGames ?? [])];

  const refresh = (workspace: Workspace): Workspace => {
    if (workspace.demoScheduleVersion === 3) return workspace;
    const template = templates.find((sample) => sample.project?.name === workspace.project?.name);

    const dates = <T extends object>(key: string, item: T, sample: T | undefined): T => {
      const old = DEMO_V2_DATES[key];
      if (!old || !sample) return item;
      const patch: Record<string, string> = {};
      for (const [field, oldValue] of Object.entries(old)) {
        const saved = item[field as keyof T];
        const next = sample[field as keyof T];
        if (saved === oldValue && typeof next === 'string') patch[field] = next;
      }
      return { ...item, ...patch };
    };
    const items = <T extends { id: string }>(collection: string, saved: T[], samples: T[]): T[] =>
      saved.map((item) => dates(`${collection}:${item.id}`, item, samples.find((s) => s.id === item.id)));

    // The event / fund catalog is in every workspace (also empty accounts), so it always follows the current catalog.
    const events = items('events', workspace.events, EVENTS).map((event) => {
      const sample = EVENTS.find((e) => e.id === event.id);
      const before = workspace.events.find((e) => e.id === event.id);
      return sample && before && event.start !== before.start ? { ...event, when: sample.when } : event;
    });
    const funds = items('funds', workspace.funds, FUNDS);
    if (!template) return { ...workspace, demoScheduleVersion: 3, events, funds };

    const project = workspace.project;
    return {
      ...workspace,
      demoScheduleVersion: 3,
      project: project && template.project ? dates(`project:${project.name}`, project, template.project) : project,
      goals: items('goals', workspace.goals, template.goals),
      milestones: items('milestones', workspace.milestones, template.milestones),
      touchpoints: items('touchpoints', workspace.touchpoints, template.touchpoints),
      events,
      funds,
      // The old "demo submission is due in 2 days" bell notice becomes the next-event notice.
      notifications: workspace.notifications.map((notice) => {
        const sample = template.notifications.find((n) => n.id === notice.id);
        return notice.id === 'n2' && sample && /demo submission is due/.test(notice.title) ? { ...notice, title: sample.title, meta: sample.meta } : notice;
      }),
    };
  };

  return { ...state, ...refresh(state), otherGames: state.otherGames?.map(refresh) };
}
