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
  if (isDungeon) {
    // Dungeon Observatory vaulted stone backdrop
    drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, 62, palette.c2, palette.c3, 2);
    // Starry void windows
    for (const wx of [24, 76, 128]) {
      ctx.fillStyle = palette.c3;
      ctx.fillRect(wx, 8, 12, 24);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(wx + 2, 10, 8, 20);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(wx + 3, 12, 6, 16);
      drawStarSparkle(ctx, wx + 6, 18, animTime * 2 + wx, isBoss ? palette.accent : palette.c0);
    }
    // Stone pillars
    for (const px of [6, 46, 106, 146]) {
      ctx.fillStyle = palette.c3;
      ctx.fillRect(px, 0, 10, 62);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(px + 2, 0, 3, 62);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(px + 5, 0, 3, 62);
    }
    // Altar dais for boss
    if (isBoss) {
      ctx.fillStyle = palette.c3;
      ctx.fillRect(42, 50, 76, 12);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(44, 52, 72, 3);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(74, 56, 12, 2);
    }
    // Dungeon floor
    drawDitherRect(ctx, 0, 62, CANVAS_WIDTH, CANVAS_HEIGHT - 62, palette.c1, palette.c2, 4);
  } else {
    // Overworld / Ashen Woods sky & horizon
    ctx.fillStyle = palette.c0;
    ctx.fillRect(0, 0, CANVAS_WIDTH, 42);
    drawDitherRect(ctx, 0, 42, CANVAS_WIDTH, 20, palette.c0, palette.c1, 2);
    // Distant tree silhouettes
    ctx.fillStyle = palette.c2;
    for (let tx = 0; tx < CANVAS_WIDTH; tx += 14) {
      const h = 14 + ((tx * 7) % 10);
      ctx.fillRect(tx, 62 - h, 12, h);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(tx + 2, 62 - h + 2, 8, h - 4);
      ctx.fillStyle = palette.c2;
    }
    // Grassy arena ground
    ctx.fillStyle = palette.c1;
    ctx.fillRect(0, 62, CANVAS_WIDTH, CANVAS_HEIGHT - 62);
    ctx.fillStyle = palette.c2;
    for (let gx = 8; gx < CANVAS_WIDTH; gx += 22) {
      ctx.fillRect(gx, 70, 4, 1);
      ctx.fillRect(gx + 10, 88, 5, 1);
    }
  }
  // Crisp horizon line
  ctx.fillStyle = palette.c3;
  ctx.fillRect(0, 62, CANVAS_WIDTH, 2);
}
