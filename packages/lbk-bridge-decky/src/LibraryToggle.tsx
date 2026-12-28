import { ToggleField } from '@decky/ui';
import { type SwitchSource, useLibrarySwitch } from '@lbk/bridge-core/use-library-switch';
import { useEffect, useState, useSyncExternalStore } from 'react';

const hooks = { useEffect, useState, useSyncExternalStore };

interface LibraryToggleProps {
  source: SwitchSource;
}

export function LibraryToggle({ source }: LibraryToggleProps) {
  const field = useLibrarySwitch(hooks, source);
  return field && <ToggleField {...field} />;
}
