import type { LbkPage } from './lbk-page-data';
import type { LbkPageNews } from './lbk-page-file';
import type { SteamReact } from './steam-react';
import { createViewKit, stop } from './steam-view';

const VISIBLE_NEWS = 3;
const NOTICE_INTERVAL_MS = 50;
const NOTICE_WAIT_MS = 5000;
const NAME = 'lbk-page';

// Steam's values for its own news card; its class names change with every build.
const CSS = `
.${NAME}{container-type:inline-size;padding:0 0 24px 10px;color:#929799;font-size:13px}
.${NAME}__heading{margin-bottom:10px;color:#b8bcbf;font-size:14px;letter-spacing:.5px;text-transform:uppercase}
.${NAME}__date{margin:18px 0 8px;font-size:13px;text-transform:uppercase}
.${NAME}__card{display:flex;align-items:stretch;gap:12px;margin-top:14px;padding:12px;background:radial-gradient(100% 80% at 64% 95%,#6b737f4d 0%,#3e465080 20%,#24282f80 100%);box-shadow:0 0 12px #00000025;cursor:pointer;transition:background .2s ease-out}
.${NAME}__date + .${NAME}__card{margin-top:0}
.${NAME}__card:hover,.${NAME}__card:focus{background:radial-gradient(100% 80% at 64% 95%,#99aecc4d 0%,#7d96b821 40%,#5368681a 100%);outline:none}
.${NAME}__image{flex:none;width:274px;height:154px;object-fit:cover}
.${NAME}__text{min-width:0}
.${NAME}__type{text-transform:uppercase}
.${NAME}__title{color:#ccc;font-size:18px;font-weight:300}
.${NAME}__card:hover .${NAME}__title,.${NAME}__card:focus .${NAME}__title{color:#fff}
.${NAME}__summary{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:5}
.${NAME}__changes{max-width:600px;margin:10px 0 0;padding-left:18px;list-style:disc;line-height:1.45}
.${NAME}__more,.${NAME}__link{display:inline-block;padding:7px 16px;border-radius:2px;background:#3d4450;color:#dcdedf;cursor:pointer}
.${NAME}__more{margin-top:14px}
.${NAME}__more:hover,.${NAME}__more:focus{background:#67707b;color:#fff;outline:none}
@container (max-width:560px){.${NAME}__card{flex-direction:column}}
.${NAME}--tv{padding:8px 2.8vw 40px;font-size:16px}
.${NAME}--tv .${NAME}__links{display:flex;gap:12px;margin-bottom:18px}
.${NAME}--tv .${NAME}__link{padding:10px 20px;background:#23262e}
.${NAME}--tv .${NAME}__title{font-size:22px}
.${NAME}--tv .${NAME}__changes{max-width:none}
.${NAME}--tv .gpfocus.${NAME}__link{background:#fff;color:#0e141b}
.${NAME}--tv .gpfocus.${NAME}__card{background:radial-gradient(100% 80% at 64% 95%,#99aecc4d 0%,#7d96b821 40%,#5368681a 100%);box-shadow:0 0 0 2px #fff}
.${NAME}--tv .gpfocus .${NAME}__title{color:#fff}
`;

export interface PageProps {
  page: LbkPage;
  open(url: string): void;
}

interface NewsProps {
  page: LbkPage;
  // Focus would be lost with a pressed «more» button, so Big Picture lists everything.
  everything: boolean;
}

interface NewsState {
  all: boolean;
  expanded: readonly string[];
}

const linkText = ({ page }: PageProps): string => page.links[0].label;

export function createLbkPageView(
  react: SteamReact,
  findNotice: (document: Document) => HTMLElement | undefined
) {
  const { Component, Focusable, element } = react;
  const { button, portal, guarded } = createViewKit(react);
  const div = (part: string, children: unknown): object =>
    element('div', { className: `${NAME}__${part}`, children }, part);
  // Every Steam window has its own document, so the styles travel with the block.
  const styles = element('style', { children: CSS }, 'style');

  const changes = ({ highlights }: LbkPageNews): object =>
    element(
      'ul',
      {
        className: `${NAME}__changes`,
        children: highlights.map((text) => element('li', { children: text }, text)),
      },
      'changes'
    );

  const card = (
    { labels, image }: LbkPage,
    item: LbkPageNews,
    expanded: boolean,
    toggle: () => void
  ): object =>
    button(
      {
        className: `${NAME}__card`,
        'aria-expanded': expanded,
        children: [
          element('img', { className: `${NAME}__image`, src: image, alt: '' }, 'image'),
          div('text', [
            div('type', `${labels.type} ${item.version}`),
            div('title', item.title),
            expanded ? changes(item) : div('summary', changes(item)),
          ]),
        ],
      },
      toggle,
      item.version
    );

  class News extends Component<NewsProps, NewsState> {
    state: NewsState = { all: false, expanded: [] };

    private toggle(version: string): void {
      const { expanded } = this.state;
      this.setState({
        expanded: expanded.includes(version)
          ? expanded.filter((other) => other !== version)
          : [...expanded, version],
      });
    }

    render(): unknown {
      const { page, everything } = this.props;
      const { all, expanded } = this.state;
      const shown = everything || all ? page.news : page.news.slice(0, VISIBLE_NEWS);
      const items = shown.flatMap((item, i) => [
        item.date !== shown[i - 1]?.date &&
          element(
            'div',
            { className: `${NAME}__date`, children: item.date },
            `date-${item.version}`
          ),
        card(page, item, expanded.includes(item.version), () =>
          this.toggle(item.version)
        ),
      ]);
      const more =
        shown.length < page.news.length &&
        button(
          { className: `${NAME}__more`, children: page.labels.more },
          () => this.setState({ all: true }),
          'more'
        );
      return element('div', { children: [...items, more] });
    }
  }

  class Label extends Component<PageProps, { host: HTMLElement | null }> {
    state: { host: HTMLElement | null } = { host: null };
    private readonly text: { current: HTMLElement | null } = { current: null };
    // Not from the state: React hands an unmounting component its last committed one.
    private host: HTMLElement | undefined;
    private notice: HTMLElement | undefined;
    private timer: ReturnType<typeof setTimeout> | undefined;

    // In the menu Steam folds a narrow row into there is no region: the label stays plain text there.
    componentDidMount(): void {
      const text = this.text.current;
      if (text?.closest('[role="region"]') && this.props.page.news.length > 0) {
        this.takeNoticePlace(text.ownerDocument, NOTICE_WAIT_MS / NOTICE_INTERVAL_MS);
      }
    }

    componentWillUnmount(): void {
      clearTimeout(this.timer);
      this.host?.remove();
      if (this.notice) {
        this.notice.style.display = '';
      }
    }

    // Steam mounts the columns of a page some frames after its link row.
    private takeNoticePlace(document: Document, attempts: number): void {
      const notice = findNotice(document);
      if (notice) {
        const host = document.createElement('div');
        notice.before(host);
        // Steam's right column floats, and the block must not run under it.
        host.style.display = 'flow-root';
        notice.style.display = 'none';
        this.notice = notice;
        this.host = host;
        this.setState({ host });
      } else if (attempts > 0) {
        this.timer = setTimeout(
          () => this.takeNoticePlace(document, attempts - 1),
          NOTICE_INTERVAL_MS
        );
      }
    }

    render(): unknown {
      const { page } = this.props;
      const { host } = this.state;
      const text = element(
        'span',
        { ref: this.text, children: linkText(this.props) },
        'text'
      );
      return host
        ? [
            text,
            portal(
              host,
              element('div', {
                className: NAME,
                onClick: stop,
                children: [
                  styles,
                  div('heading', page.labels.news),
                  element(News, { page, everything: false }, 'news'),
                ],
              })
            ),
          ]
        : text;
    }
  }

  const Section = ({ page, open }: PageProps): object =>
    element(Focusable, {
      'flow-children': 'column',
      className: `${NAME} ${NAME}--tv`,
      children: [
        styles,
        element(
          Focusable,
          {
            'flow-children': 'row',
            className: `${NAME}__links`,
            children: page.links.map(({ label, url }) =>
              button(
                { role: 'link', className: `${NAME}__link`, children: label },
                () => open(url),
                url
              )
            ),
          },
          'links'
        ),
        element(News, { page, everything: true }, 'news'),
      ],
    });

  const GuardedLabel = guarded<PageProps>('LBK page', Label, linkText);
  const GuardedSection = guarded<PageProps>('LBK page', Section, () => null);

  return {
    // The block is put in place on mount, so it mounts anew once there is news to show.
    label: (props: PageProps): object =>
      element(GuardedLabel, { ...props }, `${NAME}-${props.page.news.length > 0}`),
    section: (props: PageProps): object => element(GuardedSection, { ...props }, NAME),
  };
}
