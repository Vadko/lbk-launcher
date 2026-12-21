import kuli from '@resources/kuli.png';
import team from '@resources/team.svg';
import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { Trans } from 'react-i18next';
import type { BannerData } from '@/main/db/banners-api';
import { t } from '@/shared/i18n/i18n';
import type { BannerType } from '@/shared/types';
import { useBannerView } from '../../hooks/useBannerView';
import { Button } from '../ui/Button';
import { AdBadge } from './AdBadge';

interface PlacementProps {
  banner: BannerData | null;
  placementType: BannerType;
  viewKey: string | null;
  isKuli?: boolean;
  supportUrl?: string;
  onView: () => void;
  onViewable: () => void;
  onClick: () => void;
  className?: string;
}

export function Placement({
  banner,
  placementType,
  viewKey,
  isKuli = false,
  supportUrl,
  onView,
  onViewable,
  onClick,
  className = '',
}: PlacementProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const isNarrowType = placementType === 'narrow';

  const [loadedImage, setLoadedImage] = useState<string | null>(null);
  // Until its image loads, the card is two pixels high and would count as seen
  const isLoading = !!banner?.image_path && banner.image_path !== loadedImage;

  useBannerView(elementRef, {
    viewKey: isLoading ? null : viewKey,
    onView,
    onViewable,
  });

  const staticBanner = () => (
    <>
      <img
        src={isNarrowType ? kuli : team}
        className={`${isNarrowType ? 'w-auto h-full max-h-11' : 'h-auto w-full mx-auto mb-auto support-banner'} object-contain object-top`}
        loading="lazy"
      />
      {isNarrowType && (
        <>
          <div>
            <p>{t('kuliPlacement.supported')}</p>{' '}
            <p className="text-color-mixed">
              <Trans
                i18nKey="kuliPlacement.beFirst"
                components={{ b: <span className="font-semibold" /> }}
              />
            </p>
          </div>

          <Button variant="primary" className="shrink-0">
            {t('kuliPlacement.goToKuli')}
          </Button>
        </>
      )}
    </>
  );

  if (!banner && !isKuli && !supportUrl) {
    return null;
  }

  const handleClick = () => {
    onClick();

    let link: string;
    if (banner?.link && banner?.image_path) {
      link = banner.link;
    } else if (isKuli) {
      link = 'https://kuli.com.ua/';
    } else if (supportUrl) {
      link = supportUrl;
    } else {
      return;
    }

    window.electronAPI.openExternal(link);
  };

  return (
    <div
      ref={elementRef}
      className={`relative glass-card glass-card-gold cursor-pointer flex items-center justify-between overflow-hidden gap-3 ${isNarrowType ? 'max-h-[90px]' : ''} ${banner ? 'p-0!' : ''} ${className}`}
      onClick={handleClick}
      role="button"
      data-gamepad-action="true"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={banner?.id ?? (isKuli ? 'kuli' : 'support')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className={`${banner?.image_path ? '' : 'flex items-center justify-between gap-3'} w-full h-full`}
        >
          {banner?.image_path ? (
            <img
              src={banner.image_path}
              className={`w-full h-full object-cover object-top ${!isNarrowType ? 'mx-auto' : ''}`}
              loading="lazy"
              onLoad={() => setLoadedImage(banner.image_path)}
              alt="Banner"
            />
          ) : (
            staticBanner()
          )}
        </motion.div>
      </AnimatePresence>
      {banner?.pricing_model && <AdBadge />}
    </div>
  );
}
