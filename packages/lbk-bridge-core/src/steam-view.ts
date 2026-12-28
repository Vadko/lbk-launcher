import type { SteamReact } from './steam-react';

export interface BubblingEvent {
  stopPropagation?(): void;
}

// A block drawn as a portal from a link hands its events to that link as well.
export const stop = (event?: BubblingEvent): void => event?.stopPropagation?.();

export function createViewKit({ Component, Focusable, element }: SteamReact) {
  return {
    button: (props: Record<string, unknown>, activate: () => void, key: string): object =>
      element(
        Focusable,
        {
          role: 'button',
          ...props,
          onActivate: (event?: BubblingEvent) => {
            stop(event);
            activate();
          },
        },
        key
      ),

    portal: (host: Element, children: unknown): object => ({
      $$typeof: Symbol.for('react.portal'),
      key: 'block',
      children,
      containerInfo: host,
      implementation: null,
    }),

    // An error above this would take Steam's whole game page down.
    guarded: <P extends object>(
      name: string,
      Inner: unknown,
      fallback: (props: P) => unknown
    ) =>
      class Boundary extends Component<P, { failed: boolean }> {
        static getDerivedStateFromError(error: unknown): { failed: boolean } {
          console.warn(`[LBK] ${name} view`, error);
          return { failed: true };
        }

        state = { failed: false };

        render(): unknown {
          return this.state.failed
            ? fallback(this.props)
            : element(Inner, Object.fromEntries(Object.entries(this.props)), 'inner');
        }
      },
  };
}
