import { browserEnv, createBridge } from '@lbk/bridge-core/bridge';
import { O } from '@mobily/ts-belt';
import { ownScriptUrl, scriptPath } from '../shared/own-script-url';
import { createSettingsPanel, type SettingsPanel } from './settings-panel';

export default function PluginMain(): SettingsPanel | undefined {
  return O.match(
    ownScriptUrl('index.js'),
    // bridge.json and achievements.json are written next to this file.
    (url) => {
      const bridge = createBridge({
        host: 'millennium',
        dataBase: new URL('./', url),
        env: browserEnv(),
      });
      bridge.start();
      return createSettingsPanel(bridge);
    },
    () => {
      console.warn(
        `[LBK] No script tag ends with ${scriptPath('index.js')}; bridge.json cannot be found`
      );
      return undefined;
    }
  );
}
