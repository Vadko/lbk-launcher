import { F } from '@mobily/ts-belt';
import { motion, useReducedMotionConfig, type Variants } from 'framer-motion';
import { useId, useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import { useFestiveMode } from '../../hooks/useFestiveMode';
import {
  LOGO_ARROW_ACCENT_PATH,
  LOGO_ARROW_MAIN_PATH,
  LOGO_B_PATH,
  LOGO_L_PATH,
} from '../../utils/lbkLogoArt';
import { CandyStripes } from '../Festive/CandyStripes';
import { SantaHat } from '../Festive/SantaHat';

interface SidebarLogoProps {
  className?: string;
  onClick: () => void;
}

const ARROW_SHIFT = 16;

const SPIN_TRANSITION = { type: 'spring', stiffness: 40, damping: 8 } as const;

const PRESS_TRANSITION = { type: 'spring', stiffness: 600, damping: 26 } as const;

// A spring would overshoot the blur below zero, which makes the filter invalid.
const ARROW_TRANSITION = {
  default: { type: 'spring', stiffness: 320, damping: 16 },
  filter: { duration: 0.25 },
} as const;

const arrowVariants = (shift: number, glowRgb: string): Variants => ({
  rest: {
    x: 0,
    y: 0,
    filter: `drop-shadow(0 0 0px rgba(${glowRgb}, 0))`,
    transition: ARROW_TRANSITION,
  },
  hover: {
    x: shift,
    y: shift,
    filter: `drop-shadow(0 0 22px rgba(${glowRgb}, 0.8))`,
    transition: ARROW_TRANSITION,
  },
});

// The tokens are space-separated triplets, which framer cannot interpolate inside a filter.
const themeRgb = (token: string): string =>
  getComputedStyle(document.documentElement)
    .getPropertyValue(token)
    .trim()
    .split(/\s+/)
    .join(', ');

// Read on the first render rather than at import, when the stylesheet may not be applied yet.
const logoArrows = F.once(() => {
  const main = themeRgb('--color-main');
  const accent = themeRgb('--color-accent');
  return {
    main,
    accent,
    mainVariants: arrowVariants(-ARROW_SHIFT, main),
    accentVariants: arrowVariants(ARROW_SHIFT, accent),
  };
});

// Paths mirror resources/logo.svg: an <img> cannot animate the arrows on their own.
export function SidebarLogo({ className, onClick }: SidebarLogoProps) {
  const isStill = useReducedMotionConfig();
  const [spins, setSpins] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const arrows = logoArrows();
  const festive = useFestiveMode();
  // React's ids carry characters that a url(#…) reference does not parse
  const stripesId = `candy-${useId().replace(/[^\w-]/g, '')}`;

  return (
    <motion.button
      type="button"
      aria-label={t('sidebarNav.home')}
      className={`rounded-lg outline-hidden focus-visible:ring-2 focus-visible:ring-color-main/50 ${className}`}
      initial="rest"
      animate="rest"
      whileHover={isStill ? undefined : 'hover'}
      onTapStart={() => setIsPressed(true)}
      onTap={() => setIsPressed(false)}
      onTapCancel={() => setIsPressed(false)}
      onClick={() => {
        setSpins((count) => count + 1);
        onClick();
      }}
    >
      <svg
        aria-hidden
        viewBox="0 0 512 512"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="w-full h-full overflow-visible"
      >
        {festive && (
          <defs>
            <CandyStripes id={stripesId} />
          </defs>
        )}
        {/* Press state, not whileTap: its release would reset the arrows' hover variant. */}
        <motion.g
          animate={{ scale: isPressed && !isStill ? 0.94 : 1 }}
          transition={PRESS_TRANSITION}
        >
          <path d={LOGO_L_PATH} fill={festive ? `url(#${stripesId})` : 'white'} />
          <path d={LOGO_B_PATH} fill="white" />
          {festive && <SantaHat />}
        </motion.g>
        <motion.g animate={{ rotate: spins * 360 }} transition={SPIN_TRANSITION}>
          <motion.path
            variants={arrows.mainVariants}
            d={LOGO_ARROW_MAIN_PATH}
            fill={`rgb(${arrows.main})`}
          />
          <motion.path
            variants={arrows.accentVariants}
            d={LOGO_ARROW_ACCENT_PATH}
            fill={`rgb(${arrows.accent})`}
          />
        </motion.g>
      </svg>
    </motion.button>
  );
}
