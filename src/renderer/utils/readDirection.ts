import type { Direction } from './spatialNavigation';
import { GAMEPAD_AXIS, GAMEPAD_BUTTON } from './standardGamepad';

const STICK_DEADZONE = 0.5;

// The D-pad wins over the left stick, and the stick over its deadzone goes by its larger axis
export function readDirection(gp: Gamepad): Direction | null {
  if (gp.buttons[GAMEPAD_BUTTON.DPAD_UP]?.pressed) {
    return 'up';
  }
  if (gp.buttons[GAMEPAD_BUTTON.DPAD_DOWN]?.pressed) {
    return 'down';
  }
  if (gp.buttons[GAMEPAD_BUTTON.DPAD_LEFT]?.pressed) {
    return 'left';
  }
  if (gp.buttons[GAMEPAD_BUTTON.DPAD_RIGHT]?.pressed) {
    return 'right';
  }
  const x = gp.axes[GAMEPAD_AXIS.LEFT_X] ?? 0;
  const y = gp.axes[GAMEPAD_AXIS.LEFT_Y] ?? 0;
  if (Math.max(Math.abs(x), Math.abs(y)) < STICK_DEADZONE) {
    return null;
  }
  if (Math.abs(x) > Math.abs(y)) {
    return x > 0 ? 'right' : 'left';
  }
  return y > 0 ? 'down' : 'up';
}
