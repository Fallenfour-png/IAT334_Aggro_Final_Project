import { useNavigate } from 'react-router-dom';
import { useStore } from '../../state/store';

/**
 * "Try live demo": open the Hollow Signal demo game's Home. If it isn't the open game it is switched in;
 * the demo data only comes back when no demo game is left (an empty account, or it was removed),
 * so a returning visitor keeps their own changes.
 */
export function useTryDemo() {
  const { state, reset, switchGame } = useStore();
  const navigate = useNavigate();
  return () => {
    if (!(state.seed === 'demo' && state.project)) {
      const index = (state.otherGames ?? []).findIndex((w) => w.seed === 'demo' && w.project);
      if (index >= 0) switchGame(index);
      else reset('demo');
    }
    navigate('/home');
  };
}
