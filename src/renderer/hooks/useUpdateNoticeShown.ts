import { useAppUpdateStore } from '../store/useAppUpdateStore';
import { useSettingsStore } from '../store/useSettingsStore';

export function useUpdateNoticeShown(): boolean {
  const enabled = useSettingsStore((state) => state.appUpdateNotificationsEnabled);
  const pending = useAppUpdateStore((state) => state.isAvailable || state.isDownloaded);
  return enabled && pending;
}
