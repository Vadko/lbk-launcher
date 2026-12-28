import { invokeViaPlugin, isPluginConnected } from './bridge-server';
import { PluginBridgeError } from './protocol';

export async function reloadPluginData(
  op: 'translationsReload' | 'lbkPageReload'
): Promise<void> {
  if (!isPluginConnected()) {
    return;
  }
  try {
    await invokeViaPlugin(op, {});
  } catch (error) {
    // The plugin of an older LBK runs until the next Steam restart.
    if (!(error instanceof PluginBridgeError && error.code === 'outdated')) {
      console.warn(`[SteamBridge] ${op} failed:`, error);
    }
  }
}
