/* eslint-disable no-restricted-syntax -- stand-ins for DOM elements and Steam's React need the double cast */
import { createTranslationsView } from '@lbk/bridge-core/library-translations-view';
import { type SteamReact, steamReact } from '@lbk/bridge-core/steam-react';
import { Component, createElement, type ElementType, isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const react: SteamReact = {
  Component: Component as unknown as SteamReact['Component'],
  Focusable: 'button',
  element: (type, props, key) => createElement(type as ElementType, { ...props, key }),
};
const view = createTranslationsView(react);

const labels = {
  link: 'Patch',
  title: 'Title',
  open: 'Open',
  more: 'More',
  toggle: 'Show',
  toggleHint: 'Hint',
  unknownTeam: 'Unknown',
};
const entries = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `id-${i}`,
    slug: 'game',
    team: `Team ${i}`,
    info: 'Done',
  }));
const propsFor = (count: number, open = vi.fn()) => ({
  appid: 10,
  entries: entries(count),
  labels,
  open,
  listOpen: false,
  toggleList: vi.fn(),
});

function html(element: object): string {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  return renderToStaticMarkup(element as React.ReactElement);
}

type Props = Record<string, unknown> & { children?: unknown };
function find(node: unknown, match: (props: Props) => boolean): Props | undefined {
  if (Array.isArray(node)) {
    return node.map((child) => find(child, match)).find((hit) => hit !== undefined);
  }
  if (!isValidElement<Props>(node)) {
    return undefined;
  }
  return match(node.props) ? node.props : find(node.props.children, match);
}

interface Label {
  props: ReturnType<typeof propsFor>;
  state: object;
  setState(state: object): void;
  componentDidMount(): void;
  componentWillUnmount(): void;
  render(): unknown[];
}

// Node calls listeners in the order added; on a browser's target the capturing ones go first.
class LinkElement extends EventTarget {
  private readonly bubbling: Array<[string, EventListener]> = [];

  override addEventListener(
    type: string,
    listener: EventListener,
    options?: { capture: boolean }
  ): void {
    if (!options?.capture) {
      this.bubbling.push([type, listener]);
      super.addEventListener(type, listener);
      return;
    }
    this.bubbling.forEach((added) => super.removeEventListener(...added));
    super.addEventListener(type, listener, options);
    this.bubbling.forEach((added) => super.addEventListener(...added));
  }
}

// There is no DOM here, so the label is mounted by hand into stand-ins of Steam's row and link.
function mountLabel(props: ReturnType<typeof propsFor>, steamHandler = vi.fn()) {
  const link = new LinkElement();
  link.addEventListener('click', steamHandler);
  link.addEventListener('vgp_onok', steamHandler);
  const host = { remove: vi.fn() };
  const region = { after: vi.fn(), ownerDocument: { createElement: () => host } };
  const boundary = view.link(props) as React.ReactElement;
  const Boundary = boundary.type as unknown as new (
    p: unknown
  ) => { render(): React.ReactElement };
  const inner = new Boundary(boundary.props).render();
  const label = new (inner.type as unknown as new (p: unknown) => Label)(inner.props);
  label.setState = (state) => Object.assign(label.state, state);
  const text = label.render() as unknown as { props: { ref: { current: unknown } } };
  text.props.ref.current = {
    closest: (selector: string) => (selector.includes('region') ? region : link),
  };
  label.componentDidMount();
  return { label, link };
}

describe('library translations view', () => {
  it.each([
    [1, 'Patch'],
    [3, 'Patch · 3'],
  ])('labels the link for %i translations', (count, expected) => {
    expect(html(view.link(propsFor(count)))).toContain(`>${expected}<`);
  });

  it.each([
    [3, false, 3, false],
    [5, false, 3, true],
    [5, true, 5, false],
  ])('of %i translations, expanded %s, shows %i', (count, expanded, shown, more) => {
    const markup = html(view.block(propsFor(count), expanded, vi.fn()));
    expect(markup.match(/Team \d/g)?.length).toBe(shown * 2);
    expect(markup.includes('More · 2')).toBe(more);
  });

  it('opens the list from the link instead of following it, and keeps it closed before', () => {
    const { label, link } = mountLabel(propsFor(3));
    const closed = html(createElement('p', null, label.render()[0] as React.ReactNode));
    expect(closed).toContain('Patch · 3 ▾');
    expect(label.render()).toHaveLength(1);

    link.dispatchEvent(new Event('click'));
    expect(label.props.toggleList).toHaveBeenCalledOnce();

    label.props = { ...label.props, listOpen: true };
    const [text, portal] = label.render();
    expect(html(createElement('p', null, text as React.ReactNode))).toContain('▴');
    expect(html((portal as { children: object }).children)).toContain('Team 2');
  });

  // Steam turns Enter and the gamepad's A into vgp_onok and answers it on the link itself.
  it.each(['click', 'vgp_onok'])('keeps %s from the handler of Steam', (type) => {
    const steam = vi.fn();
    const { label, link } = mountLabel(propsFor(1), steam);
    const event = new Event(type, { cancelable: true });
    link.dispatchEvent(event);
    expect(label.props.toggleList).toHaveBeenCalledOnce();
    expect(steam).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);

    label.componentWillUnmount();
    link.dispatchEvent(new Event(type));
    expect(label.props.toggleList).toHaveBeenCalledOnce();
    expect(steam).toHaveBeenCalledOnce();
  });

  it('names a team that has no name', () => {
    const props = propsFor(1);
    props.entries[0].team = '';
    expect(html(view.section(props))).toContain('>Unknown<');
  });

  it('shows the whole block at once in Big Picture, reachable by gamepad', () => {
    const markup = html(view.section(propsFor(5)));
    expect(markup.match(/Team \d/g)).toHaveLength(5 * 2);
    expect(markup).not.toContain('More');
    expect(markup).toMatch(/^<button flow-children="column"/);
  });

  it('escapes what the catalog sends', () => {
    const props = propsFor(1);
    props.entries[0].team = '<img src=x>';
    expect(html(view.block(props, false, vi.fn()))).not.toContain('<img');
  });

  it('opens the clicked translation and keeps the click from the link around it', () => {
    const open = vi.fn();
    const props = propsFor(2, open);
    const button = find(view.block(props, false, vi.fn()), (p) => 'onActivate' in p);
    const event = { stopPropagation: vi.fn() };
    (button?.onActivate as (e: unknown) => void)(event);
    expect(open).toHaveBeenCalledWith(props.entries[0]);
    expect(event.stopPropagation).toHaveBeenCalled();
  });

  it('keeps a click on empty space from the link too', () => {
    const block = view.block(propsFor(1), false, vi.fn());
    const event = { stopPropagation: vi.fn() };
    const root = find(block, (p) => 'onClick' in p);
    (root?.onClick as (e: unknown) => void)(event);
    expect(event.stopPropagation).toHaveBeenCalled();
  });
});

describe('steamReact', () => {
  class Base {}
  class Row extends Base {
    props = {};
    forceUpdate(): void {}
  }
  const steamReactOf = (fiber: unknown) =>
    steamReact(new Row(), { __reactFiber$test: fiber } as unknown as Element);

  it("takes the focusable component and the base class from Steam's own link", () => {
    const Focusable = () => null;
    const child = createElement('div');
    const focusable = {
      type: Focusable,
      memoizedProps: { onActivate: () => undefined, children: child },
    };
    const found = steamReactOf({ memoizedProps: {}, return: focusable });
    expect(found?.Focusable).toBe(Focusable);
    expect(found?.Component).toBe(Base);
    expect(html(found?.element('b', { children: 'x' }) ?? {})).toBe('<b>x</b>');
  });

  it('gives up without such a link', () => {
    expect(steamReactOf({ memoizedProps: {} })).toBeUndefined();
  });
});
