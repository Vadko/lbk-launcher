import { useEffect, useRef } from 'react';
import { useGamepadModeStore } from '../store/useGamepadModeStore';
import { createTouchReader } from '../utils/createTouchReader';
import { isValidGamepad } from '../utils/isValidGamepad';
import { INPUT_POLL_MS, subscribeGamepad } from '../utils/subscribeGamepad';

const MOUSE_THROTTLE_MS = 500;

export function useGamepadModeSwitch(): void {
  const isGamepadMode = useGamepadModeStore((s) => s.isGamepadMode);
  const setGamepadMode = useGamepadModeStore((s) => s.setGamepadMode);
  const lostInBackgroundRef = useRef(false);

  useEffect(() => {
    let lastMouseMoveAt = 0;

    const handleGamepadConnected = (e: GamepadEvent) => {
      if (!isValidGamepad(e.gamepad)) {
        return;
      }
      console.log('[App] Gamepad connected:', e.gamepad.id);
      // Chromium announces a pad to a background window too, on its first press in a game
      if (document.hasFocus() || lostInBackgroundRef.current) {
        lostInBackgroundRef.current = false;
        setGamepadMode(true);
      }
    };

    const handleGamepadDisconnected = (e: GamepadEvent) => {
      console.log('[App] Gamepad disconnected:', e.gamepad.id);
      if (!Array.from(navigator.getGamepads()).some(isValidGamepad)) {
        // A pad that sleeps during a game and wakes up brings the mode back
        if (useGamepadModeStore.getState().isGamepadMode && !document.hasFocus()) {
          lostInBackgroundRef.current = true;
        }
        setGamepadMode(false);
      }
    };

    const handleMouseMove = () => {
      const now = Date.now();
      if (now - lastMouseMoveAt < MOUSE_THROTTLE_MS) {
        return;
      }
      lastMouseMoveAt = now;
      lostInBackgroundRef.current = false;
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
    const isTouched = createTouchReader();
    return subscribeGamepad(
      ({ pads, resumed }) => {
        if (isTouched(pads, resumed)) {
          setGamepadMode(true);
        }
      },
      { intervalMs: INPUT_POLL_MS }
    );
  }, [isGamepadMode, setGamepadMode]);
}
