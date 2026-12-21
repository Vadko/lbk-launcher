interface SnowmanIconProps {
  size?: number;
  className?: string;
}

export function SnowmanIcon({ size = 24, className = '' }: SnowmanIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="6" r="4" />
      <path d="M12 14h.01" />
      <path d="M12 18h.01" />
      <path d="M2 9h2V7" />
      <path d="M7 12 4 9" />
      <path d="M17.8 11.1 20 9" />
      <path d="M20 7v2h2" />
      <path d="M9 8.7a7 7 0 1 0 6 0" />
      <path d="M5 22h14" />
    </svg>
  );
}
