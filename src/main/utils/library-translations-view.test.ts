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

const labels = { link: 'Patch', title: 'Title', open: 'Open', more: 'More' };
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
  const rowWith = (fiber: unknown) => ({
    instance: new Row(),
    region: {
      querySelector: () => ({ __reactFiber$test: fiber }),
    } as unknown as Element,
  });

  it("takes the focusable component and the base class from Steam's own link", () => {
    const Focusable = () => null;
    const child = createElement('div');
    const focusable = {
      type: Focusable,
      memoizedProps: { onActivate: () => undefined, children: child },
    };
    const found = steamReact(rowWith({ memoizedProps: {}, return: focusable }));
    expect(found?.Focusable).toBe(Focusable);
    expect(found?.Component).toBe(Base);
    expect(html(found?.element('b', { children: 'x' }) ?? {})).toBe('<b>x</b>');
  });

  it('gives up without such a link', () => {
    expect(steamReact(rowWith({ memoizedProps: {} }))).toBeUndefined();
  });
});
