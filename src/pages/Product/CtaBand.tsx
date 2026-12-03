import { Link } from 'react-router-dom';
import { useTryDemo } from './useTryDemo';

/** Purple controller-pattern band that closes each page ("See Aggro in action." / "Plan the launch…"). */
export function CtaBand({ title, sub, large = false }: { title: string; sub?: string; large?: boolean }) {
  const tryDemo = useTryDemo();
  return (
    <section className={`mk-cta${large ? ' mk-cta--large' : ''}`}>
      <h2 className={large ? 'mk-h1' : 'mk-h2'}>{title}</h2>
      {sub && <p className="mk-body-m">{sub}</p>}
      <div className="mk-actions">
        <button type="button" className="mk-btn mk-btn--white" onClick={tryDemo}>
          Try live demo
        </button>
        <Link to="/process" className="mk-btn mk-btn--dark">
          See how we designed it
        </Link>
      </div>
    </section>
  );
}
