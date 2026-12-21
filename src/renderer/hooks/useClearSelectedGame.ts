import { useEffect } from 'react';
import { useStore } from '../store/useStore';

// A page with no game of its own leaves no game picked in the sidebar
export function useClearSelectedGame(): void {
  const setSelectedGame = useStore((state) => state.setSelectedGame);
  useEffect(() => {
    setSelectedGame(null);
  }, [setSelectedGame]);
}
