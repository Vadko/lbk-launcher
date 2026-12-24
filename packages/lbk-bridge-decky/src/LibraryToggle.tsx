import { ToggleField } from '@decky/ui';
import type { Bridge } from '@lbk/bridge-core/bridge';
import { useLibrarySwitch } from '@lbk/bridge-core/use-library-switch';
import { useEffect, useState, useSyncExternalStore } from 'react';

const hooks = { useEffect, useState, useSyncExternalStore };

interface LibraryToggleProps {
  bridge: Bridge;
}

export function LibraryToggle({ bridge }: LibraryToggleProps) {
  const field = useLibrarySwitch(hooks, bridge);
  return field && <ToggleField {...field} />;
}
