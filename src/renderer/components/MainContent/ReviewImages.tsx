import { ChevronLeftIcon, ChevronRightIcon, XIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from '@/shared/i18n/i18n';

interface ReviewImagesProps {
  images: string[];
}

const NAV_BUTTON =
  'absolute top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors cursor-pointer';

export function ReviewImages({ images }: ReviewImagesProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const isOpen = openIndex !== null;

  const close = () => setOpenIndex(null);
  const step = (direction: -1 | 1) =>
    setOpenIndex((current) =>
      current === null ? current : (current + direction + images.length) % images.length
    );
  // The keydown listener reads the current image count without resubscribing
  const stepByKey = useEffectEvent(step);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
      } else if (e.key === 'ArrowLeft') {
        stepByKey(-1);
      } else if (e.key === 'ArrowRight') {
        stepByKey(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (images.length === 0) {
    return null;
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {images.map((url, index) => (
          <button
            key={url}
            type="button"
            onClick={() => setOpenIndex(index)}
            className="w-16 h-16 overflow-hidden rounded-lg border border-white/10 hover:border-color-main transition-colors cursor-zoom-in"
            data-gamepad-action
          >
            <img
              src={url}
              alt={t('gameReviews.screenshotAlt', { number: String(index + 1) })}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>

      {openIndex !== null &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-xl cursor-zoom-out"
            onClick={close}
          >
            <button
              type="button"
              onClick={close}
              aria-label={t('common.close')}
              data-gamepad-cancel
              className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <XIcon size={22} className="text-white" />
            </button>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className={`${NAV_BUTTON} left-6`}
                  aria-label={t('gallery.previous')}
                  onClick={(e) => {
                    e.stopPropagation();
                    step(-1);
                  }}
                >
                  <ChevronLeftIcon size={26} className="text-white" />
                </button>
                <button
                  type="button"
                  className={`${NAV_BUTTON} right-6`}
                  aria-label={t('gallery.next')}
                  onClick={(e) => {
                    e.stopPropagation();
                    step(1);
                  }}
                >
                  <ChevronRightIcon size={26} className="text-white" />
                </button>
              </>
            )}
            <img
              src={images[openIndex]}
              alt={t('gameReviews.screenshotAlt', { number: String(openIndex + 1) })}
              className="max-w-[90vw] max-h-[95vh] object-contain rounded-lg cursor-default"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.getElementById('root') ?? document.body
        )}
    </>
  );
}
