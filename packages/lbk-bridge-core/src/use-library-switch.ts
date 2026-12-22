import type { Bridge } from './bridge';
import type { LibraryLabels } from './library-translations-file';

// Each host brings its own copy of Steam's React.
export type ReactHooks = Pick<
  typeof import('react'),
  'useEffect' | 'useState' | 'useSyncExternalStore'
>;

interface LibrarySwitch {
  label: string;
  description: string;
  checked: boolean;
  onChange(checked: boolean): void;
}

// Null until LBK's labels are read; without translations.json there is nothing to switch either.
export function useLibrarySwitch(
  react: ReactHooks,
  { librarySettings, libraryLabels }: Pick<Bridge, 'librarySettings' | 'libraryLabels'>
): LibrarySwitch | null {
  const [labels, setLabels] = react.useState<LibraryLabels>();
  const checked = react.useSyncExternalStore(
    librarySettings.subscribe,
    librarySettings.shown
  );
  react.useEffect(() => {
    void libraryLabels().then(setLabels);
  }, [libraryLabels]);
  return labels
    ? {
        label: labels.toggle,
        description: labels.toggleHint,
        checked,
        onChange: librarySettings.setShown,
      }
    : null;
}
