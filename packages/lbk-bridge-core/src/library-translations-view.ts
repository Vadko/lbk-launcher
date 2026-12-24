import type { LibraryLabels, TranslationEntry } from './library-translations-file';
import type { SteamReact } from './steam-react';

const VISIBLE_ENTRIES = 3;
const NAME = 'lbk-translations';
// Steam turns Enter and the gamepad's A into vgp_onok, without a click.
const ACTIVATIONS = ['click', 'vgp_onok'];

const CSS = `
.${NAME}{margin:4px 20px 16px;padding:10px 14px;background:rgba(14,20,27,.45);border-left:3px solid #f7d13d;color:#dcdedf;font-size:13px}
.${NAME}__title{margin-bottom:4px;color:#8b929a;font-size:12px;letter-spacing:.5px;text-transform:uppercase}
.${NAME}__row{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;padding:5px 0}
.${NAME}__team{flex:1 1 160px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.${NAME}__info{color:#8b929a}
.${NAME}__button{padding:5px 12px;border-radius:2px;background:#3d4450;cursor:pointer;white-space:nowrap}
.${NAME}__button:hover,.${NAME}__button:focus{background:#67707b;color:#fff;outline:none}
.${NAME}__more{display:inline-block;margin-top:6px}
.${NAME}--tv{margin:0 0 24px;padding:16px 20px;font-size:18px}
.${NAME}--tv .${NAME}__title{font-size:14px}
.${NAME}--tv .${NAME}__button{padding:10px 20px}
.${NAME}--tv .${NAME}__button.gpfocus{background:#fff;color:#0e141b}
`;

export interface ViewProps {
  appid: number;
  entries: readonly TranslationEntry[];
  labels: LibraryLabels;
  listOpen: boolean;
  toggleList(): void;
  open(entry: TranslationEntry): void;
}

interface LabelState {
  host: HTMLElement | null;
  expanded: boolean;
}

interface BubblingEvent {
  stopPropagation?(): void;
}

// The block is a portal from the link's label, so React hands its events to the link as well.
const stop = (event?: BubblingEvent): void => event?.stopPropagation?.();

const linkText = ({ entries, labels }: ViewProps): string =>
  entries.length > 1 ? `${labels.link} · ${entries.length}` : labels.link;

export function createTranslationsView({ Component, Focusable, element }: SteamReact) {
  const button = (
    className: string,
    text: string,
    activate: () => void,
    key: string
  ): object =>
    element(
      Focusable,
      {
        role: 'button',
        className,
        onActivate: (event?: BubblingEvent) => {
          stop(event);
          activate();
        },
        children: text,
      },
      key
    );

  const entryRow = (entry: TranslationEntry, { labels, open }: ViewProps): object => {
    const team = entry.team || labels.unknownTeam;
    return element(
      'div',
      {
        className: `${NAME}__row`,
        children: [
          element(
            'span',
            { className: `${NAME}__team`, title: team, children: team },
            'team'
          ),
          element('span', { className: `${NAME}__info`, children: entry.info }, 'info'),
          button(`${NAME}__button`, labels.open, () => open(entry), 'open'),
        ],
      },
      entry.id
    );
  };

  const blockContent = (
    props: ViewProps,
    limit: number,
    expand?: () => void
  ): unknown[] => {
    const { entries, labels } = props;
    const shown = entries.slice(0, limit);
    const hidden = entries.length - shown.length;
    return [
      // Every Steam window has its own document, so the styles travel with the block.
      element('style', { children: CSS }, 'style'),
      element('div', { className: `${NAME}__title`, children: labels.title }, 'title'),
      ...shown.map((entry) => entryRow(entry, props)),
      expand &&
        hidden > 0 &&
        button(
          `${NAME}__button ${NAME}__more`,
          `${labels.more} · ${hidden}`,
          expand,
          'more'
        ),
    ];
  };

  const block = (props: ViewProps, expanded: boolean, expand: () => void): object =>
    element('div', {
      className: NAME,
      onClick: stop,
      children: blockContent(
        props,
        expanded ? props.entries.length : VISIBLE_ENTRIES,
        expand
      ),
    });

  class Label extends Component<ViewProps, LabelState> {
    state: LabelState = { host: null, expanded: false };
    private readonly text: { current: HTMLElement | null } = { current: null };
    private link: Element | null = null;

    // In the menu Steam folds a narrow row into there is no region: the label stays plain text there.
    componentDidMount(): void {
      const region = this.text.current?.closest('[role="region"]');
      if (!region) {
        return;
      }
      const host = region.ownerDocument.createElement('div');
      region.after(host);
      this.link = this.text.current?.closest('[role="link"]') ?? null;
      for (const type of ACTIVATIONS) {
        this.link?.addEventListener(type, this.toggleList, { capture: true });
      }
      this.setState({ host });
    }

    componentWillUnmount(): void {
      for (const type of ACTIVATIONS) {
        this.link?.removeEventListener(type, this.toggleList, { capture: true });
      }
      this.state.host?.remove();
    }

    // Captured before Steam's own listeners on the link and in React's root, which open its page.
    private readonly toggleList = (event: Event): void => {
      event.stopImmediatePropagation();
      event.preventDefault();
      this.props.toggleList();
    };

    render(): unknown {
      const { host, expanded } = this.state;
      const { listOpen } = this.props;
      const arrow = listOpen ? ' ▴' : ' ▾';
      const text = element(
        'span',
        { ref: this.text, children: linkText(this.props) + (host ? arrow : '') },
        'text'
      );
      if (!host) {
        return text;
      }
      if (!listOpen) {
        return [text];
      }
      const expand = () => this.setState({ expanded: true });
      return [
        text,
        {
          $$typeof: Symbol.for('react.portal'),
          key: 'block',
          children: block(this.props, expanded, expand),
          containerInfo: host,
          implementation: null,
        },
      ];
    }
  }

  // Big Picture's version lists everything: focus would be lost with a pressed «more» button.
  const Section = (props: ViewProps): object =>
    element(Focusable, {
      'flow-children': 'column',
      className: `${NAME} ${NAME}--tv`,
      children: blockContent(props, props.entries.length),
    });

  // An error above this would take Steam's whole game page down.
  const guarded = (Inner: unknown, fallback: (props: ViewProps) => unknown) =>
    class Boundary extends Component<ViewProps, { failed: boolean }> {
      static getDerivedStateFromError(error: unknown): { failed: boolean } {
        console.warn('[LBK] library translations view', error);
        return { failed: true };
      }

      state = { failed: false };

      render(): unknown {
        return this.state.failed
          ? fallback(this.props)
          : element(Inner, { ...this.props }, 'inner');
      }
    };
  const GuardedLabel = guarded(Label, linkText);
  const GuardedSection = guarded(Section, () => null);

  return {
    block,
    // Keyed by app: Steam keys its links by label, and every element reads as the same text there.
    link: (props: ViewProps): object =>
      element(GuardedLabel, { ...props }, `lbk-${props.appid}`),
    section: (props: ViewProps): object =>
      element(GuardedSection, { ...props }, `lbk-${props.appid}`),
  };
}
