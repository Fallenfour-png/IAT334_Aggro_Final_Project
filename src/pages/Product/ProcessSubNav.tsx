import { useEffect, useState, type MouseEvent } from 'react';

export const PROCESS_SECTIONS = [
  { id: 'research', label: 'Research' },
  { id: 'concept', label: 'Concept' },
  { id: 'personas', label: 'Personas' },
  { id: 'prototyping', label: 'Structure & style' },
  { id: 'interactive-prototype', label: 'Interactive prototype' },
  { id: 'testing', label: 'Testing' },
  { id: 'results', label: 'Key changes' },
  { id: 'limitations', label: 'Limitations' },
] as const;

/** Nav (79) + sub nav (61): a section counts as current once its top passes under both bars. */
const OFFSET = 140;

/** Figma "Sub nav · Process": sticky tabs that jump to each stage and follow the scroll. */
export function ProcessSubNav() {
  const [active, setActive] = useState<string>(PROCESS_SECTIONS[0].id);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current: string = PROCESS_SECTIONS[0].id;
      for (const s of PROCESS_SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= OFFSET + 1) current = s.id;
      }
      // At the very bottom the last (short) section can't reach the bars, so it wins there.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = PROCESS_SECTIONS[PROCESS_SECTIONS.length - 1].id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    event.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(history.state, '', `#${id}`);
  };

  return (
    <nav className="mk-subnav" aria-label="Process stages">
      {PROCESS_SECTIONS.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          className={active === s.id ? 'is-active' : undefined}
          aria-current={active === s.id ? 'true' : undefined}
          onClick={(event) => jump(event, s.id)}
        >
          {s.label}
        </a>
      ))}
    </nav>
  );
}
