// Each host brings its own copy of Steam's React.
export type ReactHooks = Pick<
  typeof import('react'),
  'useEffect' | 'useState' | 'useSyncExternalStore'
>;

interface SwitchLabels {
  toggle: string;
  toggleHint: string;
}

export interface SwitchSource {
  id: string;
  // Undefined until LBK has written the file they come in.
  labels(): Promise<SwitchLabels | undefined>;
  subscribe(onChange: () => void): () => void;
  checked(): boolean;
  setChecked(checked: boolean): void;
}

interface LibrarySwitch {
  label: string;
  description: string;
  checked: boolean;
  onChange(checked: boolean): void;
}

// Null until the labels are read; without the file there is nothing to switch either.
export function useLibrarySwitch(
  react: ReactHooks,
  source: SwitchSource
): LibrarySwitch | null {
  const [labels, setLabels] = react.useState<SwitchLabels>();
  const checked = react.useSyncExternalStore(source.subscribe, source.checked);
  react.useEffect(() => {
    void source.labels().then(setLabels);
  }, [source]);
  return labels
    ? {
        label: labels.toggle,
        description: labels.toggleHint,
        checked,
        onChange: source.setChecked,
      }
    : null;
}
