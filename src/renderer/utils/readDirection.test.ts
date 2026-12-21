import { describe, expect, it } from 'vitest';
import { fakePad, pressedPad } from './gamepad.fixture';
import { readDirection } from './readDirection';
import type { Direction } from './spatialNavigation';
import { GAMEPAD_BUTTON } from './standardGamepad';

describe('readDirection', () => {
  it.each<[string, Gamepad, Direction | null]>([
    ['a pad at rest', fakePad(), null],
    ['D-pad up', pressedPad(GAMEPAD_BUTTON.DPAD_UP), 'up'],
    ['D-pad down', pressedPad(GAMEPAD_BUTTON.DPAD_DOWN), 'down'],
    ['D-pad left', pressedPad(GAMEPAD_BUTTON.DPAD_LEFT), 'left'],
    ['D-pad right', pressedPad(GAMEPAD_BUTTON.DPAD_RIGHT), 'right'],
    ['a stick inside its deadzone', fakePad({ axes: [0.4, -0.4, 0, 0] }), null],
    ['the stick pushed right', fakePad({ axes: [0.9, 0.2, 0, 0] }), 'right'],
    ['the stick pushed up', fakePad({ axes: [0.1, -0.7, 0, 0] }), 'up'],
    [
      'the D-pad against the stick',
      { ...pressedPad(GAMEPAD_BUTTON.DPAD_LEFT), axes: [0.9, 0, 0, 0] } as Gamepad,
      'left',
    ],
  ])('reads %s', (_case, pad, expected) => {
    expect(readDirection(pad)).toBe(expected);
  });
});
