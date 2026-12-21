import { PageScroll } from '../components/Layout/PageScroll';
import { NewsFeedSection } from '../components/MainContent/NewsFeedSection';
import { useClearSelectedGame } from '../hooks/useClearSelectedGame';

/**
 * Launcher news page
 * Shows NewsFeedSection
 */
export function NewsPage() {
  useClearSelectedGame();

  return (
    <PageScroll>
      <div
        className={`main-page grid grid-rows-auto grid-cols-1 gap-10 h-auto w-full max-w-[1564px]`}
      >
        <NewsFeedSection />
      </div>
    </PageScroll>
  );
}
