import { F } from '@mobily/ts-belt';

// The verdict is per device, so a rejected one is logged once instead of on every poll
const checkDevice = F.memoizeWithKey(
  (gp: Gamepad) => `${gp.id}|${gp.mapping}|${gp.buttons.length}|${gp.axes.length}`,
  (gp: Gamepad): boolean => {
    // Must have standard button layout (at least 12 buttons like Xbox/PS controllers)
    if (gp.buttons.length < 12) {
      return false;
    }

    // Must have at least 2 axes (left stick)
    if (gp.axes.length < 2) {
      return false;
    }

    // Filter out known phantom/non-standard devices by checking ID
    const id = gp.id.toLowerCase();
    const normalizedId = id.replace(/[\s_-]/g, '');

    // Canyon GP-W6/CND-GPW6 reports as a gamepad but causes phantom navigation input.
    if (id.includes('canyon') && normalizedId.includes('gpw6')) {
      console.log('[Gamepad] Rejecting problematic gamepad device:', gp.id);
      return false;
    }

    // Blacklist: devices that are NOT gamepads (joysticks, HOTAS, racing wheels, etc.)
    const nonGamepadPatterns = [
      // Flight sim devices
      'joystick',
      'stick',
      'flight',
      'hotas',
      'throttle',
      'rudder',
      'pedals',
      'yoke',
      't16000', // Thrustmaster T.16000M
      't.16000',
      'x52', // Saitek/Logitech X52 HOTAS (id may not include "saitek" after Logitech rebrand)
      'x56', // Saitek/Logitech X56 HOTAS
      // Flight sim brands (primarily make non-gamepad controllers)
      'thrustmaster',
      'saitek',
      'ch products',
      'vkb',
      'virpil',
      'winwing',
      // Racing wheels
      'wheel',
      'racing',
      'fanatec',
      'moza',
    ];

    if (nonGamepadPatterns.some((pattern) => id.includes(pattern))) {
      console.log('[Gamepad] Rejecting non-gamepad device:', gp.id);
      return false;
    }

    // Known valid gamepad patterns (brands and types)
    const validGamepadPatterns = [
      'xbox',
      'xinput',
      'playstation',
      'dualshock',
      'dualsense',
      'switch',
      'nintendo',
      'sony',
      'microsoft',
      '8bitdo',
      'logitech gamepad',
      'logitech dual',
      'steelseries',
      'razer',
      'hori',
      'powera',
      'pdp',
      'hyperkin',
      'mayflash',
      'brook',
      'gamesir',
    ];

    // Check if it matches a known gamepad brand
    if (validGamepadPatterns.some((pattern) => id.includes(pattern))) {
      return true;
    }

    // For generic devices, require the browser's standard gamepad mapping.
    // HOTAS sticks, joysticks, and other non-gamepad HID devices report
    // mapping="" — only real gamepads (XInput, DualShock/DualSense, etc.)
    // get mapping="standard". This prevents the polling hook from triggering
    // 60fps re-renders for devices whose id we don't recognize but that
    // happen to expose enough axes/buttons to look like a gamepad.
    if (gp.mapping === 'standard' && gp.axes.length >= 4 && gp.buttons.length >= 16) {
      return true;
    }

    // Reject unknown devices that don't match gamepad patterns
    console.log('[Gamepad] Rejecting unrecognized device:', gp.id, {
      buttons: gp.buttons.length,
      axes: gp.axes.length,
      mapping: gp.mapping,
    });
    return false;
  }
);

/**
 * Validate that the gamepad is a real controller, not a phantom device.
 * Some USB devices (multimedia keyboards, special mice, racing wheels without proper drivers, etc.)
 * can be incorrectly detected as gamepads by the browser.
 */
export function isValidGamepad(gp: Gamepad | null): gp is Gamepad {
  return !!gp && checkDevice(gp);
}
