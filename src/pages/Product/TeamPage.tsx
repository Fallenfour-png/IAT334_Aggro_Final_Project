import { useEffect } from 'react';
import { APP_TITLE } from './ProductLayout';

interface Member {
  name: string;
  /** Shown under the name. */
  role: string;
  /** One or two lines about what they worked on. */
  bio: string;
  linkedin?: string;
  portfolio?: string;
}

/** Fill in roles, bios and links here; a missing link shows a "Not available yet" button. */
const MEMBERS: Member[] = [
  {
    name: 'Steven Chan',
    role: 'Role',
    bio: 'One or two lines about what Steven worked on in Aggro.',
    linkedin: 'https://www.linkedin.com/in/stevenchandesign/',
    portfolio: 'https://stevenchandesign.com/',
  },
  {
    name: 'Timothy Zhang',
    role: 'Role',
    bio: 'One or two lines about what Timothy worked on in Aggro.',
    linkedin: 'https://www.linkedin.com/in/timothy-z-65a479230/',
  },
  {
    name: 'Ben Nichiporik',
    role: 'Role',
    bio: 'One or two lines about what Ben worked on in Aggro.',
    linkedin: 'https://www.linkedin.com/in/benjamin-nichiporik-77b679255/',
    portfolio: 'https://www.benjaminnichiporik.com/',
  },
  {
    name: 'Nina Vo',
    role: 'Role',
    bio: 'One or two lines about what Nina worked on in Aggro.',
    linkedin: 'https://www.linkedin.com/in/nina-vo-1b059432a/',
    portfolio: 'https://ninavo15.github.io/Nina-Final-Portfolio/',
  },
  {
    name: 'Nicholas Yokoyama',
    role: 'Role',
    bio: 'One or two lines about what Nicholas worked on in Aggro.',
  },
];

const TEACHING = [
  { name: 'Paul Brokenshire', role: 'Instructor' },
  { name: 'Aimi Gabdulkhamit', role: 'Teaching assistant' },
];

function LinkedInIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002ZM7 8.48H3V21h4V8.48Zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68Z" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

function MemberLink({ href, label, name, icon }: { href?: string; label: string; name: string; icon: React.ReactNode }) {
  if (!href) {
    return (
      <span className="mk-team-link is-off" role="link" aria-disabled="true" tabIndex={0} data-tip="Not available yet" aria-label={`${name} ${label}: not available yet`}>
        {icon}
        {label}
      </span>
    );
  }
  return (
    <a className="mk-team-link" href={href} target="_blank" rel="noopener noreferrer" aria-label={`${name} on ${label} (opens in a new tab)`}>
      {icon}
      {label}
    </a>
  );
}

/** "Our team": who built Aggro, with LinkedIn and portfolio links. */
export function TeamPage() {
  useEffect(() => {
    document.title = 'Our team · Aggro';
    return () => {
      document.title = APP_TITLE;
    };
  }, []);

  return (
    <>
      <section className="mk-section mk-team-intro">
        <h1 className="mk-display">Meet Team TSN+B</h1>
        <p className="mk-lead mk-c2">
          Five designers and developers who built Aggro, a marketing dashboard that helps indie game teams track wishlists, milestones, funds and
          events in one place.
        </p>
        <div className="mk-team-facts">
          <span>IAT 334 course project</span>
          <span>Simon Fraser University</span>
          <span>{MEMBERS.length} members</span>
        </div>
      </section>

      <section className="mk-section mk-team" aria-label="Team members">
        {MEMBERS.map((m) => (
          <article key={m.name} className="mk-team-card">
            <div className="mk-team-card__who">
              <h2 className="mk-team-card__name">{m.name}</h2>
              <p className="mk-team-card__role">{m.role}</p>
            </div>
            <p className="mk-body-2 mk-c2">{m.bio}</p>
            <div className="mk-team-card__links">
              <MemberLink href={m.linkedin} label="LinkedIn" name={m.name} icon={<LinkedInIcon />} />
              <MemberLink href={m.portfolio} label="Portfolio" name={m.name} icon={<ExternalIcon />} />
            </div>
          </article>
        ))}
      </section>

      <section className="mk-section mk-surface mk-team-teach" aria-label="Teaching team">
        <h2 className="mk-h4">With thanks to our teaching team</h2>
        <ul>
          {TEACHING.map((t) => (
            <li key={t.name}>
              <span className="mk-body-m">{t.name}</span>
              <span className="mk-body-2 mk-c2">{t.role}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
