import { describe, expect, it } from 'vitest';
import { createTouchReader } from './createTouchReader';
import { fakePad, pressedPad } from './gamepad.fixture';

const axes = (...values: number[]) => fakePad({ axes: values });
const second = (pad: Gamepad): Gamepad => ({ ...pad, index: 1 });

describe('createTouchReader', () => {
  it.each<[string, Gamepad[][], boolean[]]>([
    ['a pad at rest', [[fakePad()], [fakePad()]], [false, false]],
    ['a new press', [[fakePad()], [pressedPad(0)]], [false, true]],
    ['a new stick push', [[fakePad()], [axes(0, -1)]], [false, true]],
    ['stick drift', [[fakePad()], [axes(0.5, 0)]], [false, false]],
    ['a button still held', [[pressedPad(0)], [pressedPad(0)]], [false, false]],
    [
      'a held button let go and pressed again',
      [[pressedPad(0)], [fakePad()], [pressedPad(0)]],
      [false, false, true],
    ],
    [
      'a held stick let go and pushed again',
      [[axes(1, 0)], [axes(0, 0)], [axes(1, 0)]],
      [false, false, true],
    ],
    [
      'another button over a stuck one',
      [[pressedPad(7)], [pressedPad(7, 0)]],
      [false, true],
    ],
    [
      'a press on a pad whose hat rests at 1.29',
      [[axes(0, 1.29)], [axes(0, 1.29)], [{ ...pressedPad(0), axes: [0, 1.29] }]],
      [false, false, true],
    ],
    ['a trigger resting at -1 pulled', [[axes(0, -1)], [axes(0, 1)]], [false, true]],
    [
      'a press on the second pad beside one that never rests',
      [
        [axes(0, 1.29), second(fakePad())],
        [axes(0, 1.29), second(pressedPad(0))],
      ],
      [false, true],
    ],
  ])('after a resumed tick reads %s', (_case, ticks, expected) => {
    const isTouched = createTouchReader();

    expect(ticks.map((pads, i) => isTouched(pads, i === 0))).toEqual(expected);
  });

  it('counts a press on the first tick when nothing was resumed', () => {
    expect(createTouchReader()([pressedPad(0)], false)).toBe(true);
  });
});
