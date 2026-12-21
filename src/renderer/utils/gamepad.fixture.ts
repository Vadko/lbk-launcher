// A standard-mapping pad at rest, which isValidGamepad accepts by its "xbox" id
export const fakePad = (overrides: Partial<Gamepad> = {}): Gamepad =>
  ({
    id: 'Xbox Wireless Controller (STANDARD GAMEPAD)',
    index: 0,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({
      pressed: false,
      touched: false,
      value: 0,
    })),
    timestamp: 0,
    ...overrides,
  }) as Gamepad;

export const pressedPad = (...buttons: number[]): Gamepad =>
  fakePad({
    buttons: Array.from({ length: 17 }, (_, index) => {
      const pressed = buttons.includes(index);
      return { pressed, touched: pressed, value: pressed ? 1 : 0 };
    }),
  });
