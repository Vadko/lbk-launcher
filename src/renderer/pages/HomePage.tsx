import { MainPage } from '../components/MainContent/MainPage';
import { useClearSelectedGame } from '../hooks/useClearSelectedGame';

/**
 * Launcher home page
 * Shows InstalledGamesSection, NewGamesSection, TrendGamesSection
 */
export function HomePage() {
  useClearSelectedGame();

  return <MainPage />;
}
