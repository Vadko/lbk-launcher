import { CANDY_RED } from '../../utils/festiveColors';

interface CandyStripesProps {
  id: string;
}

// Hard stops on a repeating diagonal gradient give the candy-cane stripes without extra paths
export function CandyStripes({ id }: CandyStripesProps) {
  return (
    <linearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={206}
      y1={206}
      x2={229}
      y2={229}
      spreadMethod="repeat"
    >
      <stop offset={0} stopColor={CANDY_RED} />
      <stop offset={0.522} stopColor={CANDY_RED} />
      <stop offset={0.522} stopColor="white" />
      <stop offset={1} stopColor="white" />
    </linearGradient>
  );
}
