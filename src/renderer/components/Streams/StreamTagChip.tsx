interface StreamTagChipProps {
  tag: string;
  selected: boolean;
  onToggle: (tag: string) => void;
}

export function StreamTagChip({ tag, selected, onToggle }: StreamTagChipProps) {
  return (
    <button
      type="button"
      data-gamepad-action
      aria-pressed={selected}
      onClick={() => onToggle(tag)}
      className={`rounded-full border px-3 py-1 text-xs transition-colors ${
        selected
          ? 'border-color-accent bg-color-accent/20 text-text-main'
          : 'border-border bg-glass text-text-muted hover:bg-glass-hover'
      }`}
    >
      {tag}
    </button>
  );
}
