import { useNavigate } from 'react-router-dom';
import { useStore } from '../../state/store';

/**
 * "Try live demo": open the Games screen so the visitor picks a project.
 * The demo data only comes back when no demo project is left (an empty account,
 * or every project removed), so a returning visitor keeps their own changes.
 */
export function useTryDemo() {
  const { state, reset } = useStore();
  const navigate = useNavigate();
  return () => {
    const hasDemo = [state, ...(state.otherGames ?? [])].some((w) => w.seed === 'demo' && w.project);
    if (!hasDemo) reset('demo');
    navigate('/games');
  };
}
