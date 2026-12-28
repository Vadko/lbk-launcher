import type { Bridge } from '@lbk/bridge-core/bridge';
import {
  type ReactHooks,
  type SwitchSource,
  useLibrarySwitch,
} from '@lbk/bridge-core/use-library-switch';

type SteamReact = ReactHooks & Pick<typeof import('react'), 'createElement'>;

declare global {
  interface Window {
    // Millennium's handle to Steam's React; missing when it cannot find it in a new client.
    SP_REACT?: SteamReact;
  }
}

const TRACK = {
  position: 'relative',
  flex: 'none',
  width: 40,
  height: 22,
  padding: 0,
  border: 'none',
  borderRadius: 11,
  cursor: 'pointer',
} as const;
const KNOB = {
  position: 'absolute',
  top: 3,
  width: 16,
  height: 16,
  borderRadius: 8,
  background: '#fff',
} as const;

// What Millennium lists the plugin's settings page by; it takes only a panel with all three fields.
export interface SettingsPanel {
  title: string;
  icon: object;
  content: object;
}

export function createSettingsPanel(bridge: Bridge): SettingsPanel | undefined {
  const react = window.SP_REACT;
  if (!react) {
    return undefined;
  }
  const { createElement } = react;

  function LibrarySwitch({ source }: { source: SwitchSource }) {
    const field = useLibrarySwitch(react as SteamReact, source);
    if (!field) {
      return null;
    }
    const { label, description, checked, onChange } = field;
    return createElement(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0' } },
      createElement(
        'div',
        { style: { flex: 1 } },
        createElement('div', { style: { color: '#fff', fontSize: 14 } }, label),
        createElement(
          'div',
          { style: { marginTop: 4, color: '#8b929a', fontSize: 12 } },
          description
        )
      ),
      createElement(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': checked,
          'aria-label': label,
          onClick: () => onChange(!checked),
          style: { ...TRACK, background: checked ? '#1a9fff' : '#3d4450' },
        },
        createElement('span', { style: { ...KNOB, left: checked ? 21 : 3 } })
      )
    );
  }

  return {
    title: 'LBK Bridge',
    icon: createElement(
      'svg',
      {
        width: '1em',
        height: '1em',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
      },
      createElement('path', {
        d: 'M10 9.728V16M14 9.728V16M18 20V4M22 11l-4-4A7.5 7.5 0 0 1 6 7l-4 4M22 16H2M6 20V4',
      })
    ),
    content: createElement(
      'div',
      null,
      bridge.switches.map((source) =>
        createElement(LibrarySwitch, { key: source.id, source })
      )
    ),
  };
}
