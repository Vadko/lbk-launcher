import { CANDY_RED } from '../../utils/festiveColors';
import { CANDY_STRIPES } from '../../utils/festiveLogoArt';

interface CandyStripesProps {
  id: string;
}

export function CandyStripes({ id }: CandyStripesProps) {
  return (
    <linearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={CANDY_STRIPES.x1}
      y1={CANDY_STRIPES.y1}
      x2={CANDY_STRIPES.x2}
      y2={CANDY_STRIPES.y2}
      spreadMethod="repeat"
    >
      <stop offset={0} stopColor={CANDY_RED} />
      <stop offset={CANDY_STRIPES.edge} stopColor={CANDY_RED} />
      <stop offset={CANDY_STRIPES.edge} stopColor="white" />
      <stop offset={1} stopColor="white" />
    </linearGradient>
  );
}
