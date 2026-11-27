/**
 * High-Detail 4-Tone Pixel-Art Asset Library (32x32 Tiles/Chars, 48x48 Enemies, 72x60 Bosses).
 * Uses PixelCanvas layered drawing + automatic 1px c3 outlines + offscreen caching per palette.
 * Dependencies: pixelArtBuilder.js.
 */
import { PixelCanvas } from './pixelArtBuilder.js';

export function buildHdTile(kind, palette) {
  const p = new PixelCanvas(32, 32, palette);

  if (kind === 'GRASS_A' || kind === 'GRASS_B') {
    p.rect(0, 0, 32, 32, 1);
    const tufts = kind === 'GRASS_A' ? [[5, 6], [20, 14], [10, 24], [25, 27]] : [[8, 8], [22, 6], [4, 22], [18, 25]];
    for (const [tx, ty] of tufts) {
      p.px(tx, ty, 2); p.px(tx + 2, ty - 1, 2); p.px(tx + 1, ty + 1, 2); p.px(tx + 3, ty + 1, 2);
    }
    const flowers = kind === 'GRASS_A' ? [[14, 9], [26, 20]] : [[15, 18], [27, 10]];
    for (const [fx, fy] of flowers) {
      p.px(fx, fy - 1, 0); p.px(fx - 1, fy, 0); p.px(fx + 1, fy, 0); p.px(fx, fy + 1, 0); p.px(fx, fy, 1);
    }
    return p.canvas;
  }

  if (kind === 'PATH') {
    p.rect(0, 0, 32, 32, 1);
    const stones = [
      [1, 1, 13, 13], [16, 1, 14, 13],
      [2, 16, 12, 14], [16, 16, 15, 14],
    ];
    for (const [sx, sy, sw, sh] of stones) {
      p.rect(sx + 1, sy, sw - 2, sh, 0);
      p.rect(sx, sy + 1, sw, sh - 2, 0);
      // Subtle bottom-right bevel
      p.rect(sx + 1, sy + sh - 1, sw - 2, 1, 2);
      p.rect(sx + sw - 1, sy + 1, 1, sh - 2, 2);
    }
    return p.canvas;
  }

  if (kind === 'TREE') {
    // Trunk
    p.rect(12, 20, 8, 10, 2);
    p.rect(13, 20, 2, 9, 1);
    p.ellipse(16, 29, 7, 2, 2);
    // Layered leafy canopy clusters
    p.ellipse(16, 13, 12, 10, 2);
    p.ellipse(11, 12, 7, 6, 1);
    p.ellipse(20, 14, 7, 6, 2);
    p.ellipse(15, 8, 8, 5, 1);
    // Top-left c0 highlights
    p.ellipse(11, 8, 4, 3, 0);
    p.px(19, 8, 0); p.px(20, 9, 0);
    // Deep leaf crevices
    p.px(15, 14, 3); p.px(16, 15, 3); p.px(21, 16, 3); p.px(10, 16, 3);
    p.outlineAuto();
    return p.canvas;
  }

  if (kind === 'PINE') {
    p.rect(13, 25, 6, 5, 2);
    p.ellipse(16, 29, 6, 2, 2);
    const tiers = [[16, 20, 11, 6], [16, 14, 9, 5], [16, 9, 7, 4], [16, 5, 4, 3]];
    for (const [cx, cy, rx, ry] of tiers) {
      for (let dy = -ry; dy <= ry; dy++) {
        const w = Math.max(1, Math.floor(((dy + ry) / (ry * 2)) * rx));
        p.rect(cx - w, cy + dy, w * 2, 1, 2);
        p.rect(cx - w + 1, cy + dy, Math.max(1, w - 1), 1, 1);
        if (dy < 0) p.rect(cx - w + 1, cy + dy, Math.max(1, Math.floor(w * 0.5)), 1, 0);
      }
    }
    p.outlineAuto();
    return p.canvas;
  }

  if (kind === 'BOULDER') {
    p.ellipse(16, 24, 11, 3, 2);
    p.ellipse(16, 17, 11, 8, 2);
    p.ellipse(14, 15, 8, 6, 1);
    p.ellipse(12, 12, 5, 3, 0);
    p.px(19, 19, 3); p.px(20, 20, 3);
    p.outlineAuto();
    return p.canvas;
  }

  if (kind === 'FENCE_H') {
    p.rect(3, 10, 26, 4, 1); p.rect(3, 10, 26, 1, 0); p.rect(3, 13, 26, 1, 2);
    p.rect(3, 19, 26, 4, 1); p.rect(3, 19, 26, 1, 0); p.rect(3, 22, 26, 1, 2);
    for (const px of [3, 23]) {
      p.rect(px, 5, 6, 22, 2); p.rect(px + 1, 5, 3, 21, 1); p.rect(px + 1, 5, 3, 3, 0);
    }
    p.outlineAuto();
    return p.canvas;
  }

  if (kind === 'FENCE_V') {
    p.rect(13, 2, 6, 28, 2);
    p.rect(14, 2, 3, 28, 1);
    p.rect(11, 5, 10, 6, 1); p.rect(12, 5, 8, 2, 0);
    p.rect(11, 18, 10, 6, 1); p.rect(12, 18, 8, 2, 0);
    p.outlineAuto();
    return p.canvas;
  }

  if (kind === 'BENCH') {
    p.rect(4, 12, 24, 4, 1); p.rect(4, 12, 24, 1, 0);
    p.rect(4, 17, 24, 4, 2); p.rect(5, 17, 22, 1, 0);
    p.rect(6, 21, 3, 6, 2); p.rect(23, 21, 3, 6, 2);
    p.outlineAuto();
    return p.canvas;
  }

  if (kind === 'DUNGEON_WALL') {
    p.rect(0, 0, 32, 32, 3);
    const bricks = [
      [1, 1, 14, 9], [17, 1, 14, 9],
      [1, 12, 7, 9], [10, 12, 12, 9], [24, 12, 7, 9],
      [1, 23, 14, 8], [17, 23, 14, 8],
    ];
    for (const [bx, by, bw, bh] of bricks) {
      p.rect(bx, by, bw, bh, 2);
      p.rect(bx, by, bw, 2, 1);
      p.rect(bx + 1, by + 1, bw - 3, 1, 0);
    }
    return p.canvas;
  }

  if (kind === 'DUNGEON_FLOOR') {
    p.rect(0, 0, 32, 32, 1);
    p.rect(0, 15, 32, 1, 2);
    p.rect(15, 0, 1, 32, 2);
    p.rect(0, 31, 32, 1, 2);
    p.rect(31, 0, 1, 32, 2);
    p.px(4, 4, 0); p.px(5, 4, 0); p.px(20, 20, 0); p.px(21, 20, 0);
    p.px(11, 26, 2); p.px(24, 8, 2);
    return p.canvas;
  }

  if (kind === 'STAIRS') {
    p.rect(0, 0, 32, 32, 3);
    for (let i = 0; i < 6; i++) {
      const y = 2 + i * 5;
      p.rect(2, y, 28, 4, i < 2 ? 0 : i < 4 ? 1 : 2);
      p.rect(2, y + 3, 28, 1, 3);
    }
    return p.canvas;
  }

  if (kind === 'DOOR') {
    p.rect(0, 0, 32, 32, 3);
    p.rect(2, 2, 28, 28, 2);
    p.rect(4, 4, 10, 10, 1); p.rect(18, 4, 10, 10, 1);
    p.rect(4, 18, 10, 10, 1); p.rect(18, 18, 10, 10, 1);
    p.rect(2, 14, 28, 3, 3);
    p.rect(21, 14, 4, 6, 'A');
    return p.canvas;
  }

  if (kind === 'CRACKED_WALL') {
    const base = buildHdTile('DUNGEON_WALL', palette);
    const c = base.getContext('2d');
    c.fillStyle = palette.c3;
    for (let i = 0; i < 22; i++) {
      c.fillRect(14 + Math.round(Math.sin(i * 0.6) * 3), 4 + i, 2, 2);
    }
    return base;
  }

  if (kind === 'CHEST_CLOSED' || kind === 'CHEST_OPEN') {
    p.rect(5, 8, 22, 17, 2);
    p.rect(6, 9, 20, 4, kind === 'CHEST_OPEN' ? 0 : 1);
    p.rect(5, 14, 22, 2, 3);
    p.rect(14, 12, 4, 6, kind === 'CHEST_OPEN' ? 3 : 'A');
    if (kind === 'CHEST_OPEN') p.rect(7, 16, 18, 5, 1);
    p.outlineAuto();
    return p.canvas;
  }

  if (kind === 'BLOCK') {
    p.rect(2, 2, 28, 28, 2);
    p.rect(3, 3, 26, 24, 1);
    p.rect(4, 4, 24, 3, 0);
    p.rect(8, 8, 16, 16, 2);
    p.rect(11, 11, 10, 10, 0);
    p.rect(14, 14, 4, 4, 3);
    p.outlineAuto();
    return p.canvas;
  }

  return p.canvas;
}

export function buildHdCharacter(charId, frame, palette) {
  const p = new PixelCanvas(32, 32, palette);
  const bob = frame % 2;
  const legOff = frame % 2 === 0 ? 0 : 1;

  // Boots
  p.rect(10, 25 + legOff, 4, 4, 2);
  p.rect(18, 25 - legOff, 4, 4, 2);

  // Body / Armor / Robe
  if (charId === 'LYRA') {
    p.rect(9, 15 + bob, 14, 11, 2);
    p.rect(11, 16 + bob, 10, 9, 1);
    p.rect(14, 17 + bob, 4, 7, 0);
    // Astral staff
    p.rect(25, 8 + bob, 2, 20, 2);
    p.rect(24, 6 + bob, 4, 4, 'A');
    p.px(25, 7 + bob, 0);
  } else if (charId === 'BRAM') {
    p.rect(7, 14 + bob, 18, 12, 2);
    p.rect(9, 15 + bob, 14, 8, 1);
    p.rect(14, 17 + bob, 4, 4, 'A');
    // Runic Axe
    p.rect(25, 9 + bob, 2, 16, 2);
    p.rect(23, 8 + bob, 6, 5, 0);
  } else if (charId === 'KAEL') {
    p.rect(9, 15 + bob, 14, 10, 2);
    p.rect(11, 16 + bob, 10, 6, 1);
    p.rect(14, 17 + bob, 4, 3, 'A'); // Crimson clasp
    // Sword on right
    p.rect(24, 11 + bob, 2, 11, 0);
    p.rect(23, 20 + bob, 4, 2, 2);
  } else {
    // NPC
    p.rect(9, 15 + bob, 14, 10, 2);
    p.rect(11, 16 + bob, 10, 7, 1);
  }

  // Head & Face
  p.ellipse(16, 9 + bob, 6, 5, 0);
  // Eyes
  p.rect(13, 9 + bob, 2, 2, 3);
  p.rect(18, 9 + bob, 2, 2, 3);

  // Hair / Helm / Hood
  if (charId === 'KAEL') {
    p.rect(10, 3 + bob, 12, 3, 2);
    p.rect(9, 5 + bob, 14, 2, 'A'); // Crimson headband
  } else if (charId === 'LYRA') {
    p.rect(9, 3 + bob, 14, 4, 2);
    p.px(8, 8 + bob, 0); p.px(24, 8 + bob, 0); // Elven ears
  } else if (charId === 'BRAM') {
    p.rect(9, 3 + bob, 14, 5, 2);
    p.rect(7, 2 + bob, 3, 3, 0); p.rect(22, 2 + bob, 3, 3, 0); // Horns
    p.rect(11, 12 + bob, 10, 4, 0); // Beard
  } else {
    p.rect(10, 3 + bob, 12, 4, 2);
  }

  p.outlineAuto();
  return p.canvas;
}

export function buildHdEnemy(spriteKey, palette) {
  if (spriteKey === 'MALAKOR') {
    const p = new PixelCanvas(72, 60, palette);
    // Spread tattered astral wings
    p.ellipse(16, 30, 14, 12, 2);
    p.ellipse(56, 30, 14, 12, 2);
    p.ellipse(14, 26, 9, 6, 1);
    p.ellipse(58, 26, 9, 6, 1);
    // Flowing cloak & torso
    p.ellipse(36, 36, 16, 18, 2);
    p.ditherRect(24, 26, 24, 22, 2, 3, 2);
    // Armor pauldrons
    p.ellipse(22, 24, 7, 5, 1);
    p.ellipse(50, 24, 7, 5, 1);
    p.rect(18, 20, 6, 2, 0); p.rect(48, 20, 6, 2, 0);
    // Horned Crown & Visage
    p.ellipse(36, 16, 9, 8, 2);
    p.rect(25, 5, 4, 9, 0); p.rect(43, 5, 4, 9, 0);
    p.rect(31, 14, 3, 3, 'A'); p.rect(38, 14, 3, 3, 'A');
    // Glowing Crimson Star Core
    p.ellipse(36, 32, 6, 6, 'A');
    p.ellipse(36, 32, 3, 3, 0);
    p.outlineAuto();
    return p.canvas;
  }

  if (spriteKey === 'AUTOMATON') {
    const p = new PixelCanvas(64, 56, palette);
    // Legs
    p.rect(18, 40, 10, 12, 2); p.rect(36, 40, 10, 12, 2);
    // Massive torso & pauldrons
    p.rect(14, 16, 36, 26, 2);
    p.ditherRect(18, 20, 28, 18, 1, 2, 2);
    p.ellipse(12, 22, 8, 7, 1); p.ellipse(52, 22, 8, 7, 1);
    p.rect(6, 28, 8, 14, 2); p.rect(50, 28, 8, 14, 2);
    // Visor head
    p.rect(22, 6, 20, 12, 1);
    p.rect(25, 10, 14, 4, 3);
    p.rect(27, 11, 4, 2, 'A'); p.rect(33, 11, 4, 2, 'A');
    // Crimson Reactor Core
    p.ellipse(32, 29, 6, 6, 'A');
    p.ellipse(32, 29, 3, 3, 0);
    p.outlineAuto();
    return p.canvas;
  }

  // Standard 48x44 detailed RPG monsters
  const p = new PixelCanvas(48, 44, palette);
  if (spriteKey === 'SLIME') {
    p.ellipse(24, 25, 18, 13, 2);
    p.ellipse(22, 22, 14, 10, 1);
    p.ellipse(17, 17, 6, 4, 0);
    p.rect(16, 22, 4, 5, 3); p.rect(28, 22, 4, 5, 3);
    p.px(17, 23, 0); p.px(29, 23, 0);
    p.rect(18, 30, 12, 2, 3);
  } else if (spriteKey === 'WOLF') {
    // Sabretooth beast
    p.ellipse(26, 24, 13, 9, 1);
    p.ditherRect(18, 18, 16, 10, 1, 2, 2);
    p.ellipse(14, 16, 8, 7, 1);
    p.rect(9, 7, 4, 6, 2); p.rect(16, 7, 4, 6, 2); // Ears
    p.rect(10, 15, 3, 2, 'A'); // Eye
    p.rect(8, 21, 2, 4, 0); p.rect(12, 21, 2, 4, 0); // Fangs
    p.rect(14, 31, 4, 9, 2); p.rect(32, 31, 4, 9, 2); // Legs
    p.rect(37, 12, 5, 10, 2); // Raised tail
  } else if (spriteKey === 'GOBLIN') {
    p.rect(16, 28, 5, 11, 2); p.rect(27, 28, 5, 11, 2);
    p.ellipse(24, 23, 10, 8, 2);
    p.ditherRect(17, 18, 14, 9, 1, 2, 2);
    p.ellipse(24, 12, 8, 7, 1);
    p.rect(8, 8, 8, 4, 1); p.rect(32, 8, 8, 4, 1); // Pointed ears
    p.rect(19, 11, 3, 2, 'A'); p.rect(26, 11, 3, 2, 'A');
    p.rect(35, 16, 3, 14, 0); // Jagged blade
  } else if (spriteKey === 'WISP') {
    p.ellipse(24, 22, 13, 14, 2);
    p.ellipse(24, 20, 10, 11, 'A');
    p.ellipse(24, 19, 6, 7, 0);
    p.rect(19, 18, 3, 4, 3); p.rect(26, 18, 3, 4, 3);
  } else if (spriteKey === 'GARGOYLE') {
    p.ellipse(10, 18, 8, 10, 2); p.ellipse(38, 18, 8, 10, 2);
    p.ellipse(24, 24, 10, 12, 2);
    p.ellipse(24, 13, 7, 6, 1);
    p.rect(16, 4, 3, 6, 0); p.rect(29, 4, 3, 6, 0);
    p.rect(20, 12, 3, 2, 'A'); p.rect(26, 12, 3, 2, 'A');
    p.rect(17, 34, 4, 7, 2); p.rect(27, 34, 4, 7, 2);
  } else {
    // SENTINEL
    p.rect(17, 28, 5, 12, 2); p.rect(26, 28, 5, 12, 2);
    p.rect(14, 15, 20, 15, 1);
    p.rect(18, 5, 12, 10, 1);
    p.rect(20, 9, 8, 3, 3); p.rect(22, 10, 4, 1, 'A');
    p.rect(8, 6, 3, 34, 0); // Halberd
    p.rect(31, 16, 10, 14, 2); p.rect(33, 18, 6, 10, 0); // Tower Shield
  }
  p.outlineAuto();
  return p.canvas;
}
