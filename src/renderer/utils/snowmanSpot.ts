export const DROP_SIZE = 64;

interface SpotArea {
  left: number;
  top: number;
  width: number;
  height: number;
}

// Clear of the page title above and the gamepad hint bar below
const MARGIN = { side: 24, top: 72, bottom: 96 };

const along = (
  start: number,
  length: number,
  before: number,
  after: number,
  r: number
) => {
  const room = length - before - after - DROP_SIZE;
  return room > 0
    ? start + before + Math.floor(r * room)
    : start + Math.round((length - DROP_SIZE) / 2);
};

export const randomSpot = (area: SpotArea, random: () => number) => ({
  x: along(area.left, area.width, MARGIN.side, MARGIN.side, random()),
  y: along(area.top, area.height, MARGIN.top, MARGIN.bottom, random()),
});

export interface Obstacle {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const FREE_SPOT_TRIES = 24;

export const covers = (spot: { x: number; y: number }, box: Obstacle) =>
  spot.x < box.right &&
  spot.x + DROP_SIZE > box.left &&
  spot.y < box.bottom &&
  spot.y + DROP_SIZE > box.top;

const inLine = (spot: { x: number; y: number }, box: Obstacle) =>
  (spot.x < box.right && spot.x + DROP_SIZE > box.left) ||
  (spot.y < box.bottom && spot.y + DROP_SIZE > box.top);

// The gamepad's spatial step reaches neither a drop over a card nor, easily, one off every row and column, so a full page gets none
export function freeSpot(
  area: SpotArea,
  obstacles: readonly Obstacle[],
  random: () => number
): { x: number; y: number } | null {
  const spots = Array.from({ length: FREE_SPOT_TRIES }, () => randomSpot(area, random));
  const free = spots.filter((spot) => !obstacles.some((box) => covers(spot, box)));
  return (
    free.find((spot) => obstacles.some((box) => inLine(spot, box))) ?? free[0] ?? null
  );
}
