import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useClearSelectedGame } from '../hooks/useClearSelectedGame';
import { useGamepadModeStore } from '../store/useGamepadModeStore';

const SITE_ORIGIN = 'https://lbklauncher.com';

/**
 * Page for pages from the site
 */
export function SitePage() {
  useClearSelectedGame();
  const isGamepadMode = useGamepadModeStore((state) => state.isGamepadMode);
  const { page } = useParams<{ page: string }>();
  const [iframeHeight, setIframeHeight] = useState<number | null>(null);
  const [measuredPage, setMeasuredPage] = useState(page);

  // Reset the height when navigating to another site page, to avoid briefly
  // showing the previous page's height before the new postMessage arrives
  if (measuredPage !== page) {
    setMeasuredPage(page);
    setIframeHeight(null);
  }

  // The site reports its actual height via postMessage (a cross-origin
  // iframe doesn't allow reading scrollHeight directly), so scrolling happens
  // at the launcher page level rather than inside the iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== SITE_ORIGIN) {
        return;
      }
      const { data } = event;
      if (
        data &&
        typeof data === 'object' &&
        data.type === 'resize' &&
        typeof data.height === 'number'
      ) {
        setIframeHeight(data.height);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div
      data-gamepad-main-content
      className={`flex-1 flex justify-center px-8 ${isGamepadMode ? 'py-4' : ''} overflow-y-auto custom-scrollbar`}
    >
      <div className="main-page w-full max-w-[1564px] py-4">
        <iframe
          src={`${SITE_ORIGIN}/${page}?page=only`}
          title="Site Page"
          scrolling="no"
          style={{ height: iframeHeight ? `${iframeHeight}px` : '80vh' }}
          allowTransparency={true}
          className="block w-full border-none rounded-xl"
        />
      </div>
    </div>
  );
}
