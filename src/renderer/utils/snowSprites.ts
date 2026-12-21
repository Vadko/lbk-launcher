import { A } from '@mobily/ts-belt';
import { CREAM, PEACH, SNOW } from './festiveColors';
import type { FlakeKind } from './snowflakes';

const SPRITE = 64;

function sprite(draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE;
  canvas.height = SPRITE;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(SPRITE / 2, SPRITE / 2);
    draw(ctx);
  }
  return canvas;
}

// The eight-petal rose of Ukrainian embroidery, which reads as a snowflake
const rose = (petal: string) => (ctx: CanvasRenderingContext2D) => {
  for (const i of A.range(0, 7)) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, -17);
    ctx.lineTo(0, -30);
    ctx.lineTo(-4.5, -17);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? petal : CREAM;
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fillStyle = CREAM;
  ctx.fill();
};

const crystal = (ctx: CanvasRenderingContext2D) => {
  ctx.strokeStyle = SNOW;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (const i of A.range(0, 5)) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -28);
    ctx.moveTo(0, -14);
    ctx.lineTo(-7, -21);
    ctx.moveTo(0, -14);
    ctx.lineTo(7, -21);
    ctx.moveTo(0, -22);
    ctx.lineTo(-4, -26);
    ctx.moveTo(0, -22);
    ctx.lineTo(4, -26);
    ctx.stroke();
    ctx.restore();
  }
};

const dot = (ctx: CanvasRenderingContext2D) => {
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, SPRITE / 2);
  glow.addColorStop(0, 'rgba(244, 247, 251, 1)');
  glow.addColorStop(0.45, 'rgba(244, 247, 251, 0.85)');
  glow.addColorStop(1, 'rgba(244, 247, 251, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
};

export function createSnowSprites(): Record<FlakeKind, HTMLCanvasElement> {
  return {
    dot: sprite(dot),
    crystal: sprite(crystal),
    rose: sprite(rose(SNOW)),
    rosePeach: sprite(rose(PEACH)),
  };
}
