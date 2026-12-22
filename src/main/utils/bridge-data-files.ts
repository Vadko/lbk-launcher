export const BRIDGE_DATA_FILES = [
  'bridge.json',
  'achievements.json',
  'translations.json',
] as const;

export type BridgeDataFile = (typeof BRIDGE_DATA_FILES)[number];
