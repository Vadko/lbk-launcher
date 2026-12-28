/* eslint-disable no-restricted-syntax -- stand-ins for DOM elements and Steam's React need the double cast */
import { createLbkPageView } from '@lbk/bridge-core/lbk-page-view';
import type { SteamReact } from '@lbk/bridge-core/steam-react';
import { Component, createElement, type ElementType, isValidElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const react: SteamReact = {
  Component: Component as unknown as SteamReact['Component'],
  Focusable: 'button',
  element: (type, props, key) => createElement(type as ElementType, { ...props, key }),
};

const version = (n: number, date = `day ${n}`) => ({
  version: `2.${n}.0`,
  date,
  title: `Title ${n}`,
  highlights: ['First change.', 'Second change'],
});
const pageWith = (news = [version(4), version(3), version(2), version(1)]) => ({
  labels: {
    news: 'News',
    type: 'Update',
    more: 'More',
    toggle: 'Show',
    toggleHint: 'Hint',
  },
  links: [
    { label: 'Site', url: 'https://site' },
    { label: 'Donate', url: 'https://donate' },
  ],
  image: 'data:image/jpeg;base64,AA',
  news,
});

type Props = Record<string, unknown> & { children?: unknown };
interface Mounted {
  props: object;
  state: object;
  setState(state: object): void;
  componentDidMount?(): void;
  componentWillUnmount?(): void;
  render(): unknown;
}

function all(node: unknown, match: (props: Props) => boolean): Props[] {
  if (Array.isArray(node)) {
    return node.flatMap((child) => all(child, match));
  }
  if (!isValidElement<Props>(node)) {
    // A portal is no element, but its children are.
    const children =
      typeof node === 'object' && node !== null && 'children' in node
        ? node.children
        : undefined;
    return children === undefined ? [] : all(children, match);
  }
  const inner = all(node.props.children, match);
  return match(node.props) ? [node.props, ...inner] : inner;
}
const withClass = (name: string) => (props: Props) =>
  String(props.className ?? '')
    .split(' ')
    .includes(name);

// There is no DOM here, so components are mounted by hand.
function mount(element: unknown): Mounted {
  if (!isValidElement<object>(element)) {
    throw new Error('not an element');
  }
  const instance = new (element.type as unknown as new (props: object) => Mounted)(
    element.props
  );
  instance.setState = (state) => {
    instance.state = { ...instance.state, ...state };
  };
  return instance;
}
const newsOf = (node: unknown): Mounted => {
  const holder = all(node, (props) => {
    const children = [props.children].flat();
    return children.some((child) => isValidElement(child) && child.key === 'news');
  })[0];
  return mount(
    [holder.children].flat().find((c) => isValidElement(c) && c.key === 'news')
  );
};

describe('news in Big Picture', () => {
  const open = vi.fn();
  const view = createLbkPageView(react, () => undefined);
  const section = () => {
    const boundary = mount(view.section({ page: pageWith(), open }));
    const inner = boundary.render();
    if (!isValidElement<object>(inner)) {
      throw new Error('no section');
    }
    return (inner.type as (props: object) => unknown)(inner.props);
  };

  it('opens a link', () => {
    const [, donate] = all(section(), withClass('lbk-page__link'));
    (donate.onActivate as () => void)();
    expect(open).toHaveBeenCalledWith('https://donate');
  });

  it('lists every version without a «more» button', () => {
    const news = newsOf(section()).render();
    expect(all(news, withClass('lbk-page__card'))).toHaveLength(4);
    expect(all(news, withClass('lbk-page__more'))).toHaveLength(0);
  });

  it('lists the changes, cut short until the card is expanded', () => {
    const news = newsOf(section());
    const card = () => all(news.render(), withClass('lbk-page__card'))[0];
    const look = () => ({
      expanded: card()['aria-expanded'],
      short: all(card().children, withClass('lbk-page__summary')).length,
      changes: all(card().children, (props) => props.children === 'Second change').length,
    });
    expect(look()).toEqual({ expanded: false, short: 1, changes: 1 });
    (card().onActivate as () => void)();
    expect(look()).toEqual({ expanded: true, short: 0, changes: 1 });
    (card().onActivate as () => void)();
    expect(look()).toEqual({ expanded: false, short: 1, changes: 1 });
  });

  it('heads versions of one day once', () => {
    const page = pageWith([version(2, 'today'), version(1, 'today')]);
    const boundary = mount(view.section({ page, open }));
    const inner = boundary.render() as React.ReactElement<object>;
    const news = newsOf((inner.type as (props: object) => unknown)(inner.props)).render();
    expect(all(news, withClass('lbk-page__date'))).toHaveLength(1);
  });
});

describe('news on the desktop', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function mountLabel(page = pageWith(), inRow = true) {
    const host = { style: {}, remove: vi.fn() };
    const notice = { style: { display: '' }, before: vi.fn() };
    const found: { notice?: typeof notice } = {};
    const view = createLbkPageView(
      react,
      () => found.notice as unknown as HTMLElement | undefined
    );
    const inner = mount(view.label({ page, open: vi.fn() })).render();
    const label = mount(inner);
    const text = all(label.render(), () => true)[0] as Props & {
      ref?: { current: unknown };
    };
    if (text.ref) {
      text.ref.current = {
        ownerDocument: { createElement: () => host },
        closest: () => (inRow ? {} : null),
      };
    }
    label.componentDidMount?.();
    const blocks = () => all(label.render(), withClass('lbk-page')).length;
    return { label, host, notice, found, blocks };
  }

  it('waits for the notice, then takes its place', () => {
    const { host, notice, found, blocks } = mountLabel();
    vi.advanceTimersByTime(1000);
    expect(blocks()).toBe(0);
    found.notice = notice;
    vi.advanceTimersByTime(50);
    expect(blocks()).toBe(1);
    expect(notice.before).toHaveBeenCalledWith(host);
    expect(notice.style.display).toBe('none');
  });

  it('gives the notice back when it goes', () => {
    const { label, host, notice, found } = mountLabel();
    found.notice = notice;
    vi.advanceTimersByTime(50);
    label.componentWillUnmount?.();
    expect(host.remove).toHaveBeenCalled();
    expect(notice.style.display).toBe('');
  });

  // React hands an unmounting component its last committed state, which may have no host yet.
  it('takes its place away even when it was never drawn', () => {
    const { label, host, notice, found } = mountLabel();
    found.notice = notice;
    vi.advanceTimersByTime(50);
    label.state = { host: null };
    label.componentWillUnmount?.();
    expect(host.remove).toHaveBeenCalled();
  });

  it('starts anew when news appears under an open page', () => {
    const view = createLbkPageView(react, () => undefined);
    const keyWith = (page: ReturnType<typeof pageWith>) => {
      const label = view.label({ page, open: vi.fn() });
      return isValidElement(label) ? label.key : undefined;
    };
    expect(keyWith(pageWith())).not.toBe(keyWith(pageWith([])));
  });

  it('stops waiting when the player leaves', () => {
    const { label, notice, found } = mountLabel();
    label.componentWillUnmount?.();
    found.notice = notice;
    vi.advanceTimersByTime(6000);
    expect(notice.before).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('gives up after five seconds and keeps the link', () => {
    const { blocks } = mountLabel();
    vi.advanceTimersByTime(6000);
    expect(vi.getTimerCount()).toBe(0);
    expect(blocks()).toBe(0);
  });

  it.each<[string, Parameters<typeof mountLabel>]>([
    ["in Steam's overflow menu", [pageWith(), false]],
    ['without news', [pageWith([]), true]],
  ])('leaves the notice alone %s', (_case, args) => {
    const { notice, found, blocks } = mountLabel(...args);
    found.notice = notice;
    vi.advanceTimersByTime(6000);
    expect(blocks()).toBe(0);
    expect(notice.style.display).toBe('');
  });
});
