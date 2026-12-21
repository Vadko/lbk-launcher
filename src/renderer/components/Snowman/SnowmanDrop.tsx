import { motion } from 'framer-motion';
import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from '@/shared/i18n/i18n';
import { useSnowmanDropPlacement } from '../../hooks/useSnowmanDropPlacement';
import { type SnowmanDropState, useSnowmanStore } from '../../store/useSnowmanStore';
import { useSubscriptionsStore } from '../../store/useSubscriptionsStore';
import { flightTarget } from '../../utils/snowmanDropPlacement';
import { localDay } from '../../utils/snowmanDrops';
import { partMarkup } from '../../utils/snowmanMarkup';
import { covers, DROP_SIZE } from '../../utils/snowmanSpot';
import { svgIdSuffix } from '../../utils/svgIdSuffix';

interface Flight {
  drop: SnowmanDropState;
  x: number;
  y: number;
}

const SWAY = {
  opacity: { duration: 0.3 },
  scale: { duration: 0.3 },
  rotate: { duration: 1.8, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
  y: { duration: 1.4, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
} as const;

const FLIGHT = { duration: 0.6, ease: [0.4, 0, 0.2, 1] } as const;

export function SnowmanDrop() {
  const pending = useSnowmanStore((state) => state.pending);
  const collect = useSnowmanStore((state) => state.collect);
  const setPending = useSnowmanStore((state) => state.setPending);
  const [flight, setFlight] = useState<Flight | null>(null);
  const flying = flight && flight.drop === pending ? flight : null;
  const placed = useSnowmanDropPlacement(pending, flying !== null);
  const suffix = svgIdSuffix(useId());

  if (!pending || !placed) {
    return null;
  }

  const { placement, frame } = placed;
  const { partId } = pending;
  const left = frame.left + placement.x;
  const top = frame.top + placement.y - frame.scrollTop;
  // Fixed to the window, so it hides once the content it sits on scrolls out of view
  const inView = top >= frame.top && top + DROP_SIZE <= frame.bottom;
  const underBar = frame.bars.some((bar) => covers({ x: left, y: top }, bar));
  const handleCollect = () => {
    collect(partId, localDay(new Date()));
    useSubscriptionsStore
      .getState()
      .showToast({ type: 'snowman-part', gameId: '', gameName: '', snowmanPart: partId });
    setFlight({ drop: pending, ...flightTarget({ x: left, y: top }) });
  };

  return createPortal(
    <motion.button
      type="button"
      onClick={flying ? undefined : handleCollect}
      aria-label={t('snowman.dropLabel', { part: t(`snowman.parts.${partId}`) })}
      data-gamepad-action
      data-snowman-drop
      className="fixed z-40 rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-color-main/60 drop-shadow-[0_0_14px_rgba(255,236,170,0.55)]"
      style={{
        left,
        top,
        width: DROP_SIZE,
        height: DROP_SIZE,
        visibility: (inView && !underBar) || flying ? 'visible' : 'hidden',
      }}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={
        flying
          ? { opacity: 0, scale: 0.3, x: flying.x, y: flying.y, rotate: 0 }
          : { opacity: 1, scale: 1, rotate: [-6, 6], y: [0, -4] }
      }
      transition={flying ? FLIGHT : SWAY}
      onAnimationComplete={() => {
        if (flying) {
          setPending(null);
        }
      }}
    >
      <span
        className="block w-full h-full [&>svg]:block"
        // The markup is built from the bundled art only, never from outside input
        dangerouslySetInnerHTML={{ __html: partMarkup(partId, suffix) }}
      />
    </motion.button>,
    placement.root
  );
}
