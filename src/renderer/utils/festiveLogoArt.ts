// The hat's paths are in the Figma logo frame's units; the transform maps them onto the logo's 512 frame
export const SANTA_HAT_TRANSFORM = 'matrix(1.50537 0 0 1.50537 -10 0)';

export const SANTA_HAT_BODY_PATH =
  'M200.041 112.05C178.964 89.5693 146.362 85.1959 119.7 102.734C102.055 114.606 94.9293 132.004 99.9234 148.05C101.911 141.712 107.909 134.125 115.932 131.628C125.422 128.894 131.41 141.771 134.247 159.368L200.041 112.05Z';

export const SANTA_HAT_SHADE_PATH =
  'M119.699 102.735C102.054 114.607 94.9284 132.005 99.9226 148.051C101.91 141.712 107.909 134.125 115.932 131.628C122.876 129.907 128.136 132.67 131.712 139.917C130.426 124.477 128.062 109.812 119.699 102.735Z';

export const SANTA_HAT_POMPOM = { cx: 100.4, cy: 150.98, r: 9.97 } as const;

export const SANTA_HAT_TRIM_PATH =
  'M129.66 149.576L193.297 103.809C197.765 100.596 203.991 101.613 207.205 106.081C210.418 110.548 209.401 116.775 204.933 119.988L141.296 165.755C136.828 168.968 130.601 167.951 127.388 163.483C124.175 159.016 125.192 152.789 129.66 149.576Z';

// The white trim would merge with the white B, so it gets an outline in the background colour
export const SANTA_HAT_OUTLINE_WIDTH = 7.97;

// Hard stops on a repeating diagonal gradient give the candy-cane stripes without extra paths
export const CANDY_STRIPES = { x1: 206, y1: 206, x2: 229, y2: 229, edge: 0.522 } as const;
