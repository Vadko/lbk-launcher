// Higher deadzone for mode switching to prevent accidental triggers from stick drift
const MODE_SWITCH_DEADZONE = 0.8;

interface HeldInputs {
  buttons: boolean[];
  axes: number[];
}

const isDeflected = (axis: number) => Math.abs(axis) > MODE_SWITCH_DEADZONE;

// Non-standard pads can rest at a full axis or a pressed button, so a touch is a change from what was held on resume
export function createTouchReader() {
  const heldByPad = new Map<number, HeldInputs>();

  const readPad = (pad: Gamepad, resumed: boolean): boolean => {
    const held = heldByPad.get(pad.index);
    heldByPad.set(pad.index, {
      buttons: pad.buttons.map(
        ({ pressed }, i) => pressed && (resumed || !!held?.buttons[i])
      ),
      axes: pad.axes.map((axis, i) => {
        if (!isDeflected(axis)) {
          return 0;
        }
        return resumed ? axis : (held?.axes[i] ?? 0);
      }),
    });
    if (resumed) {
      return false;
    }
    return (
      pad.buttons.some(({ pressed }, i) => pressed && !held?.buttons[i]) ||
      pad.axes.some(
        (axis, i) => isDeflected(axis) && isDeflected(axis - (held?.axes[i] ?? 0))
      )
    );
  };

  // Every pad is read on every tick, or a release on a later one would be missed
  return (pads: readonly Gamepad[], resumed: boolean): boolean =>
    pads.map((pad) => readPad(pad, resumed)).some(Boolean);
}
