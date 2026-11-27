/**
 * Pixel-Art Patterns, Borders, Shadows, and Thematic Battle Backdrops.
 * Pure canvas helpers using integer coordinates for crisp 160x144 Game Boy rendering.
 * Dependencies: ids.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../data/ids.js';

export function drawDitherRect(ctx, x, y, w, h, colorA, colorB, step = 2) {
  ctx.fillStyle = colorA;
  ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  ctx.fillStyle = colorB;
  for (let py = 0; py < h; py += step) {
    const offset = ((py / step) % 2) * (step / 2);
    for (let px = offset; px < w; px += step) {
      ctx.fillRect((x + px) | 0, (y + py) | 0, 1, 1);
    }
  }
}

export function drawDropShadow(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let dy = -ry; dy <= ry; dy++) {
    const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.1))));
    ctx.fillRect((cx - span) | 0, (cy + dy) | 0, span * 2, 1);
  }
}

export function drawStarSparkle(ctx, x, y, phase, color) {
  const r = Math.floor(phase) % 2 === 0 ? 3 : 2;
  ctx.fillStyle = color;
  ctx.fillRect((x - r) | 0, y | 0, r * 2 + 1, 1);
  ctx.fillRect(x | 0, (y - r) | 0, 1, r * 2 + 1);
}

export function drawGbFrame(ctx, x, y, w, h, palette) {
  const ix = x | 0;
  const iy = y | 0;
  const iw = w | 0;
  const ih = h | 0;
  ctx.fillStyle = palette.c3;
  ctx.fillRect(ix, iy, iw, ih);
  ctx.fillStyle = palette.c1;
  ctx.fillRect(ix + 1, iy + 1, iw - 2, ih - 2);
  ctx.fillStyle = palette.c3;
  ctx.fillRect(ix + 2, iy + 2, iw - 4, ih - 4);
  ctx.fillStyle = palette.c0;
  ctx.fillRect(ix + 3, iy + 3, iw - 6, ih - 6);
}

export function drawBattleBackground(ctx, isDungeon, isBoss, animTime, palette) {
  // Clean Final Fantasy Legend / SaGa-style high-contrast upper stage
  ctx.fillStyle = palette.c0;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 60);

  if (isDungeon) {
    // Subtle dithered upper dungeon ceiling band (leaves center stage clean for monster sprites)
    drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, 10, palette.c2, palette.c0, 2);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(0, 10, CANVAS_WIDTH, 1);
    if (isBoss) {
      drawStarSparkle(ctx, 18, 22, animTime * 3, palette.accent);
      drawStarSparkle(ctx, 142, 22, animTime * 3 + 1, palette.accent);
    }
  }

  // Ground arena floor
  ctx.fillStyle = palette.c1;
  ctx.fillRect(0, 60, CANVAS_WIDTH, CANVAS_HEIGHT - 60);
  ctx.fillStyle = palette.c3;
  ctx.fillRect(0, 59, CANVAS_WIDTH, 2);

  // Subtle ground tufts
  ctx.fillStyle = palette.c2;
  for (let gx = 10; gx < CANVAS_WIDTH; gx += 24) {
    ctx.fillRect(gx, 72, 4, 1);
    ctx.fillRect(gx + 10, 88, 5, 1);
  }
}
