import { Switch } from '../ui/Switch';

interface SettingItemProps {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  onChange: () => void;
  disabled?: boolean;
}

export function SettingItem({
  id,
  title,
  description,
  enabled,
  onChange,
  disabled = false,
}: SettingItemProps) {
  return (
    <div className="flex items-center justify-between p-4 rounded-xl bg-glass border border-border">
      <div className="flex-1 pr-4">
        <h4 className="text-sm font-semibold text-text-main mb-1">{title}</h4>
        <p className="text-xs text-text-muted">{description}</p>
      </div>
      <Switch
        id={`switch-${id}`}
        label={title}
        checked={enabled}
        onCheckedChange={onChange}
        disabled={disabled}
      />
    </div>
  );
}
