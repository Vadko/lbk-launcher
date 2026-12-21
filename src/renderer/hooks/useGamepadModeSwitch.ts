import { useEffect } from 'react';
import { useGamepadModeStore } from '../store/useGamepadModeStore';
import { isValidGamepad } from '../utils/isValidGamepad';
import { INPUT_POLL_MS, subscribeGamepad } from '../utils/subscribeGamepad';

// Higher deadzone for mode switching to prevent accidental triggers from stick drift
const MODE_SWITCH_DEADZONE = 0.8;
const MOUSE_THROTTLE_MS = 500;

const isTouched = (pad: Gamepad) =>
  pad.buttons.some((button) => button.pressed) ||
  pad.axes.some((axis) => Math.abs(axis) > MODE_SWITCH_DEADZONE);

export function useGamepadModeSwitch(): void {
  const isGamepadMode = useGamepadModeStore((s) => s.isGamepadMode);
  const setGamepadMode = useGamepadModeStore((s) => s.setGamepadMode);

  useEffect(() => {
    let lastMouseMoveAt = 0;

    const handleGamepadConnected = (e: GamepadEvent) => {
      if (!isValidGamepad(e.gamepad)) {
        return;
      }
      console.log('[App] Gamepad connected:', e.gamepad.id);
      // Chromium announces a pad to a background window too, on its first press in a game
      if (document.hasFocus()) {
        setGamepadMode(true);
      }
    };

    const handleGamepadDisconnected = (e: GamepadEvent) => {
      console.log('[App] Gamepad disconnected:', e.gamepad.id);
      if (!Array.from(navigator.getGamepads()).some(isValidGamepad)) {
        setGamepadMode(false);
      }
    };

    const handleMouseMove = () => {
      const now = Date.now();
      if (now - lastMouseMoveAt < MOUSE_THROTTLE_MS) {
        return;
      }
      lastMouseMoveAt = now;
      if (useGamepadModeStore.getState().isGamepadMode) {
        setGamepadMode(false);
      }
    };

    window.addEventListener('gamepadconnected', handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', handleGamepadDisconnected);
    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('gamepadconnected', handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [setGamepadMode]);

  useEffect(() => {
    // In gamepad mode useGamepadModeNavigation reads the pad
    if (isGamepadMode) {
      return;
    }
    // What was held for a game when focus came back has to be let go before a press counts
    let armed = true;
    return subscribeGamepad(
      ({ pads, resumed }) => {
        const touched = pads.some(isTouched);
        if (resumed || !armed) {
          armed = !touched;
          return;
        }
        if (touched) {
          setGamepadMode(true);
        }
      },
      { intervalMs: INPUT_POLL_MS }
    );
  }, [isGamepadMode, setGamepadMode]);
}
