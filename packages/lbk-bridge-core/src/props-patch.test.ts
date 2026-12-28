import { describe, expect, it, vi } from 'vitest';
import { patchProps } from './props-patch';

interface Props {
  page: string;
  marks?: string[];
}

// Each test needs its own prototype, as the patch lives on it.
function makeClass() {
  class Part {
    declare props: Props;
    forceUpdate = vi.fn();
  }
  return (page: string): Part => {
    const instance = new Part();
    instance.props = { page };
    return instance;
  };
}

const isProps = (value: unknown): value is Props =>
  typeof value === 'object' && value !== null && 'page' in value;
const markOn = (page: string, mark: string) => (props: unknown) =>
  isProps(props) && props.page === page
    ? { ...props, marks: [...(props.marks ?? []), mark] }
    : undefined;

describe('patchProps shared by two features', () => {
  it('lets each extend its own page', () => {
    const create = makeClass();
    const a = create('a');
    expect(patchProps([a], markOn('a', 'first'))).toBeDefined();
    expect(patchProps([a], markOn('b', 'second'))).toBeDefined();
    expect(a.props.marks).toEqual(['first']);
    expect(create('b').props.marks).toEqual(['second']);
  });

  it('applies both on one page', () => {
    const a = makeClass()('a');
    patchProps([a], markOn('a', 'first'));
    patchProps([a], markOn('a', 'second'));
    expect(a.props.marks).toEqual(['first', 'second']);
  });

  it.each([
    ['first', ['second']],
    ['second', ['first']],
  ])('keeps the other when the %s one goes', (gone, left) => {
    const a = makeClass()('a');
    const patches = {
      first: patchProps([a], markOn('a', 'first')),
      second: patchProps([a], markOn('a', 'second')),
    };
    patches[gone as keyof typeof patches]?.dispose();
    expect(a.props.marks).toEqual(left);
  });

  it("gives Steam's own props back after the last one", () => {
    const a = makeClass()('a');
    const original = a.props;
    const first = patchProps([a], markOn('a', 'first'));
    const second = patchProps([a], markOn('a', 'second'));
    first?.dispose();
    first?.dispose();
    second?.dispose();
    expect(a.props).toBe(original);
    expect(Object.hasOwn(Object.getPrototypeOf(a), 'props')).toBe(false);
  });

  it('keeps one working when the other throws', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const a = makeClass()('a');
    patchProps([a], () => {
      throw new Error('broken');
    });
    patchProps([a], markOn('a', 'second'));
    expect(a.props.marks).toEqual(['second']);
  });
});
