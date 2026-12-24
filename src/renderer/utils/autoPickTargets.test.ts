import { describe, expect, it } from 'vitest';
import { autoPickTargets } from './autoPickTargets';

const element = (name: string, overlay = false) => ({
  name,
  closest: () => (overlay ? {} : null),
});

const barAround = (...inside: object[]) => ({
  contains: (el: object) => inside.includes(el),
});

const action = element('action');
const barAction = element('bar action');
const close = element('card close', true);

describe('autoPickTargets', () => {
  it.each([
    ['a floating card first in line', [close, action], [], [action]],
    ['a floating card as the last item', [action, close], [], [action]],
    ['nothing but the card', [close], [], []],
    ['a stuck bar over the page', [barAction, action], [barAround(barAction)], [action]],
    [
      'only a stuck bar and the card',
      [barAction, close],
      [barAround(barAction)],
      [barAction],
    ],
  ])('picks around %s', (_, onScreen, bars, expected) => {
    expect(autoPickTargets(onScreen, bars)).toEqual(expected);
  });
});
