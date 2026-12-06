interface SettingsActionCardProps {
  icon: React.ReactNode;
  iconClassName: string;
  title: string;
  description?: string;
  onClick: () => void;
  isBusy?: boolean;
  isDanger?: boolean;
}

export function SettingsActionCard({
  icon,
  iconClassName,
  title,
  description,
  onClick,
  isBusy,
  isDanger = false,
}: SettingsActionCardProps) {
  return (
    <button
      onClick={onClick}
      aria-busy={isBusy}
      className={`w-full flex items-center gap-3 p-4 rounded-xl bg-glass border border-border hover:bg-glass-hover ${isDanger ? 'hover:border-red-500/50' : 'hover:border-border-hover'} transition-all duration-300 aria-busy:opacity-60 aria-busy:cursor-wait`}
    >
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconClassName}`}
      >
        {icon}
      </div>
      <div className="flex-1 text-left">
        <h4 className="text-sm font-semibold text-text-main">{title}</h4>
        {description && <p className="text-xs text-text-muted">{description}</p>}
      </div>
    </button>
  );
}
