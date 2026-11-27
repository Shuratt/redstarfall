/**
 * Cached 4-Tone Pixel-Matrix Sprite & Tilemap Renderer (160x144 Game Boy Canvas).
 * Compiles string-grid pixel matrices from src/data/sprites.js into offscreen canvases per palette.
 * Dependencies: ids.js, sprites.js, pixel_fx.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, MAP_IDS, TILE_SIZE } from '../data/ids.js';
import { CHAR_SPRITES, ENEMY_SPRITES, TILE_SPRITES } from '../data/sprites.js';
import { drawDropShadow, drawStarSparkle } from './pixel_fx.js';

export class SpriteRenderer {
  constructor() {
    this.animTime = 0;
    this.cameraOffsetY = 0;
    this._cache = new Map();
  }

  update(dt) {
    this.animTime += dt;
  }

  _getCompiled(key, matrix, palette) {
    const cacheKey = `${palette.id}:${key}`;
    if (this._cache.has(cacheKey)) return this._cache.get(cacheKey);

    const h = matrix.length;
    const w = matrix[0]?.length || 0;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');

    const colorMap = {
      '0': palette.c0,
      '1': palette.c1,
      '2': palette.c2,
      '3': palette.c3,
      'A': palette.accent,
    };

    for (let y = 0; y < h; y++) {
      const row = matrix[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        const col = colorMap[ch];
        if (col) {
          octx.fillStyle = col;
          octx.fillRect(x, y, 1, 1);
        }
      }
    }

    this._cache.set(cacheKey, off);
    return off;
  }

  drawMatrix(ctx, key, matrix, x, y, palette, scale = 1) {
    const img = this._getCompiled(key, matrix, palette);
    if (scale === 1) {
      ctx.drawImage(img, x | 0, y | 0);
    } else {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x | 0, y | 0, (img.width * scale) | 0, (img.height * scale) | 0);
    }
  }

  renderWorld(ctx, gameState, mapData, puzzleSystem, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const isDungeon =
      mapData.id === MAP_IDS.SUNKEN_OBSERVATORY_1F || mapData.id === MAP_IDS.SUNKEN_OBSERVATORY_2F;

    const camX = Math.max(
      0,
      Math.min(mapData.width * TILE_SIZE - CANVAS_WIDTH, gameState.player.x * TILE_SIZE - CANVAS_WIDTH / 2 + 8)
    ) | 0;
    const rawCamY = Math.max(
      0,
      Math.min(mapData.height * TILE_SIZE - CANVAS_HEIGHT, gameState.player.y * TILE_SIZE - CANVAS_HEIGHT / 2 + 8)
    );
    const camY = Math.max(0, Math.min(mapData.height * TILE_SIZE - CANVAS_HEIGHT, rawCamY + this.cameraOffsetY)) | 0;

    const startCol = Math.floor(camX / TILE_SIZE);
    const endCol = Math.min(mapData.width - 1, startCol + 11);
    const startRow = Math.floor(camY / TILE_SIZE);
    const endRow = Math.min(mapData.height - 1, startRow + 10);

    for (let ty = startRow; ty <= endRow; ty++) {
      for (let tx = startCol; tx <= endCol; tx++) {
        const sx = tx * TILE_SIZE - camX;
        const sy = ty * TILE_SIZE - camY;
        const ch = mapData.grid[ty][tx];
        this._drawTile(ctx, ch, tx, ty, sx, sy, gameState, mapData, isDungeon, palette);
      }
    }

    // Multi-tile structures (cottages, tents)
    for (const st of mapData.structures || []) {
      const sx = st.x * TILE_SIZE - camX;
      const sy = st.y * TILE_SIZE - camY;
      if (st.type === 'HOUSE') {
        this.drawHouse(ctx, sx, sy, palette);
      } else if (st.type === 'TENT') {
        this.drawTent(ctx, sx, sy, palette);
      }
    }

    for (const p of mapData.puzzles || []) {
      if (p.type === 'BLOCK') {
        const pos = puzzleSystem.getBlockPos(gameState, mapData.id, p);
        this.drawMatrix(ctx, 'T_BLOCK', TILE_SPRITES.BLOCK, pos.x * TILE_SIZE - camX, pos.y * TILE_SIZE - camY, palette);
      } else if (p.type === 'PLATE') {
        const active = (gameState.puzzleStates[p.group] || []).includes(p.id);
        this._drawPlate(ctx, p.x * TILE_SIZE - camX, p.y * TILE_SIZE - camY, active, palette);
      } else if (p.type === 'SWITCH') {
        const active = (gameState.puzzleStates[p.group] || []).includes(p.id);
        this._drawSwitch(ctx, p.x * TILE_SIZE - camX, p.y * TILE_SIZE - camY, active, palette);
      } else if (p.type === 'PEDESTAL') {
        const lit =
          gameState.flags[p.flag] || (gameState.puzzleStates.obs2fSequence || []).includes(p.id);
        this._drawPedestal(ctx, p.x * TILE_SIZE - camX, p.y * TILE_SIZE - camY, p.id, lit, palette);
      }
    }

    for (const chest of mapData.chests || []) {
      const opened = gameState.openedChests.includes(chest.id);
      this.drawMatrix(
        ctx,
        opened ? 'T_CHEST_OPEN' : 'T_CHEST_CLOSED',
        opened ? TILE_SPRITES.CHEST_OPEN : TILE_SPRITES.CHEST_CLOSED,
        chest.x * TILE_SIZE - camX,
        chest.y * TILE_SIZE - camY,
        palette
      );
    }

    for (const npc of mapData.npcs || []) {
      if (npc.hideIfFlag && gameState.flags[npc.hideIfFlag]) continue;
      this._drawEntity(ctx, npc.sprite, npc.x * TILE_SIZE - camX, npc.y * TILE_SIZE - camY, palette);
    }

    this._drawPlayer(
      ctx,
      gameState.player.x * TILE_SIZE - camX,
      gameState.player.y * TILE_SIZE - camY,
      palette
    );
  }

  _drawTile(ctx, ch, tx, ty, sx, sy, gameState, mapData, isDungeon, palette) {
    const isAlt = (tx * 3 + ty * 7) % 2 === 1;
    const baseKey = isDungeon ? 'T_DFLOOR' : isAlt ? 'T_GRASS_B' : 'T_GRASS_A';
    const baseMat = isDungeon ? TILE_SPRITES.DUNGEON_FLOOR : isAlt ? TILE_SPRITES.GRASS_B : TILE_SPRITES.GRASS_A;
    this.drawMatrix(ctx, baseKey, baseMat, sx, sy, palette);

    if (ch === ',') {
      this.drawMatrix(ctx, 'T_PATH', TILE_SPRITES.PATH, sx, sy, palette);
    } else if (ch === 'T') {
      this.drawMatrix(ctx, 'T_PINE', TILE_SPRITES.PINE, sx, sy, palette);
    } else if (ch === 'R') {
      this.drawMatrix(ctx, 'T_BOULDER', TILE_SPRITES.BOULDER, sx, sy, palette);
    } else if (ch === '-') {
      this.drawMatrix(ctx, 'T_FENCE_H', TILE_SPRITES.FENCE_H, sx, sy, palette);
    } else if (ch === '|') {
      this.drawMatrix(ctx, 'T_FENCE_V', TILE_SPRITES.FENCE_V, sx, sy, palette);
    } else if (ch === '=') {
      this.drawMatrix(ctx, 'T_BENCH', TILE_SPRITES.BENCH, sx, sy, palette);
    } else if (ch === '#' || ch === 'F') {
      if (isDungeon) {
        this.drawMatrix(ctx, 'T_DWALL', TILE_SPRITES.DUNGEON_WALL, sx, sy, palette);
      } else {
        this.drawMatrix(ctx, 'T_TREE', TILE_SPRITES.TREE, sx, sy, palette);
        if (ch === 'F') {
          ctx.fillStyle = palette.c0;
          ctx.fillRect(sx + 7, sy + 14, 2, 2);
        }
      }
    } else if (ch === 'S') {
      this.drawMatrix(ctx, 'T_STAIRS', TILE_SPRITES.STAIRS, sx, sy, palette);
    } else if (ch === 'D') {
      const door = (mapData.doors || []).find((d) => d.x === tx && d.y === ty);
      if (door && gameState.flags[door.flag]) return;
      this.drawMatrix(ctx, 'T_DOOR', TILE_SPRITES.DOOR, sx, sy, palette);
    } else if (ch === 'B') {
      const barrier = (mapData.barriers || []).find((b) => b.x === tx && b.y === ty);
      if (barrier && gameState.flags[barrier.flag]) return;
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      const pulse = Math.floor(this.animTime * 4) % 2;
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 2 + pulse, sy + 2, 12 - pulse * 2, 12);
      drawStarSparkle(ctx, sx + 8, sy + 8, this.animTime * 5, palette.c0);
    } else if (ch === 'C') {
      const sw = (mapData.secretWalls || []).find((s) => s.x === tx && s.y === ty);
      if (sw && gameState.flags[sw.flag]) return;
      this.drawMatrix(ctx, 'T_CRACK', TILE_SPRITES.CRACKED_WALL, sx, sy, palette);
    }
  }

  drawHouse(ctx, sx, sy, palette) {
    const x = sx | 0;
    const y = sy | 0;
    // Right-side ground shadow
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 46, y + 24, 3, 22);
    // Main wall outline
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 2, y + 18, 44, 29);
    // Pitched Roof with c0 white gable trim & vertical shingle ribs
    for (let row = 0; row < 18; row++) {
      const inset = Math.max(0, 18 - row);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(x + inset, y + row, 48 - inset * 2, 1);
      if (row > 1) {
        ctx.fillStyle = palette.c2;
        ctx.fillRect(x + inset + 2, y + row, 44 - inset * 2, 1);
        ctx.fillStyle = palette.c3;
        for (let rx = x + inset + 6; rx < x + 44 - inset; rx += 6) {
          ctx.fillRect(rx, y + row, 1, 1);
        }
      }
      // White gable trim on bottom-left/right edge of roof
      if (row >= 14) {
        ctx.fillStyle = palette.c0;
        ctx.fillRect(x + inset + 1, y + row, 2, 1);
        ctx.fillRect(x + 45 - inset, y + row, 2, 1);
      }
    }
    // Deep eave shadow
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 2, y + 18, 44, 4);
    // Clapboard walls
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x + 4, y + 22, 40, 23);
    ctx.fillStyle = palette.c0;
    for (let wy = y + 23; wy < y + 44; wy += 4) {
      ctx.fillRect(x + 4, wy, 40, 1);
    }
    // Attic emblem
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 22, y + 19, 4, 5);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 23, y + 20, 2, 3);
    // Framed Window
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 7, y + 28, 12, 10);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 8, y + 29, 10, 8);
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x + 13, y + 29, 1, 8);
    ctx.fillRect(x + 8, y + 33, 10, 1);
    // Wooden Door
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 24, y + 27, 15, 19);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 26, y + 29, 11, 16);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 28, y + 31, 7, 3);
    ctx.fillRect(x + 34, y + 38, 2, 2);
  }

  drawTent(ctx, sx, sy, palette) {
    const x = sx | 0;
    const y = sy | 0;
    // 32x32 A-frame Tent matching reference top-left
    for (let row = 0; row < 28; row++) {
      const half = Math.min(15, 2 + Math.floor(row * 0.55));
      ctx.fillStyle = palette.c3;
      ctx.fillRect(x + 16 - half, y + row + 2, half * 2, 1);
      if (row > 2 && row < 26) {
        ctx.fillStyle = palette.c1;
        ctx.fillRect(x + 16 - half + 2, y + row + 2, half - 2, 1);
        ctx.fillStyle = palette.c2;
        ctx.fillRect(x + 16, y + row + 2, half - 2, 1);
      }
    }
    // Tent entrance
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 12, y + 18, 8, 12);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 14, y + 20, 4, 10);
  }

  _drawPlate(ctx, sx, sy, active, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 2, sy + 2, 12, 12);
    ctx.fillStyle = active ? palette.accent : palette.c2;
    ctx.fillRect(sx + 3, sy + 3, 10, 10);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 6, sy + 6, 4, 4);
  }

  _drawSwitch(ctx, sx, sy, active, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 3, sy + 3, 10, 10);
    ctx.fillStyle = active ? palette.accent : palette.c1;
    ctx.fillRect(sx + 5, sy + 5, 6, 6);
  }

  _drawPedestal(ctx, sx, sy, id, lit, palette) {
    drawDropShadow(ctx, sx + 8, sy + 14, 5, 2, palette.c2);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 3, sy + 5, 10, 10);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(sx + 4, sy + 6, 8, 8);
    ctx.fillStyle = lit ? palette.accent : palette.c0;
    ctx.fillRect(sx + 5, sy + 2, 6, 4);
    ctx.fillStyle = palette.c0;
    ctx.font = '6px monospace';
    ctx.fillText(id[0], sx + 6, sy + 13);
  }

  _drawPlayer(ctx, sx, sy, palette) {
    const bob = Math.floor(this.animTime * 4) % 2;
    this.drawMatrix(ctx, 'C_KAEL', CHAR_SPRITES.KAEL, sx, sy + bob, palette);
  }

  _drawEntity(ctx, sprite, sx, sy, palette) {
    if (sprite === 'CRYSTAL') {
      const bob = Math.floor(Math.sin(this.animTime * 4) * 1.5);
      drawDropShadow(ctx, sx + 8, sy + 14, 4, 1, palette.c2);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 5, sy + 2 + bob, 6, 11);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 6, sy + 4 + bob, 4, 7);
      drawStarSparkle(ctx, sx + 8, sy + 7 + bob, this.animTime * 4, palette.c0);
      return;
    }
    if (sprite === 'SPRING') {
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 1, sy + 2, 14, 12);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 2, sy + 3, 12, 10);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 4, sy + 5, 8, 6);
      drawStarSparkle(ctx, sx + 8, sy + 8, this.animTime * 3, palette.c2);
      return;
    }
    if (sprite === 'SIGN') {
      drawDropShadow(ctx, sx + 8, sy + 14, 4, 1, palette.c2);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 2, sy + 2, 12, 8);
      ctx.fillRect(sx + 7, sy + 10, 2, 4);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 4, sy + 4, 8, 4);
      return;
    }
    if (sprite === 'LYRA') {
      this.drawMatrix(ctx, 'C_LYRA', CHAR_SPRITES.LYRA, sx, sy, palette);
      return;
    }
    if (sprite === 'BRAM') {
      this.drawMatrix(ctx, 'C_BRAM', CHAR_SPRITES.BRAM, sx, sy, palette);
      return;
    }
    if (sprite === 'MALAKOR') {
      this.drawMatrix(ctx, 'E_MALAKOR', ENEMY_SPRITES.MALAKOR, sx - 5, sy, palette);
      return;
    }
    if (sprite === 'AUTOMATON') {
      this.drawMatrix(ctx, 'E_AUTOMATON', ENEMY_SPRITES.AUTOMATON, sx - 4, sy, palette);
      return;
    }
    this.drawMatrix(ctx, 'C_NPC', CHAR_SPRITES.NPC, sx, sy, palette);
  }

  drawBattleEnemy(ctx, enemy, cx, cy, palette) {
    const bob = Math.round(Math.sin(this.animTime * 3.5 + cx) * 1.5);
    const matrix = ENEMY_SPRITES[enemy.sprite] || ENEMY_SPRITES.SLIME;
    const scale = enemy.isBoss ? 2 : 1;
    const w = (matrix[0]?.length || 16) * scale;
    const h = matrix.length * scale;
    const x = (cx - w / 2) | 0;
    const y = (cy - h / 2 + bob) | 0;

    drawDropShadow(ctx, cx, (cy + h / 2 - 1) | 0, Math.floor(w * 0.4), enemy.isBoss ? 3 : 2, palette.c3);
    this.drawMatrix(ctx, `E_${enemy.sprite}`, matrix, x, y, palette, scale);

    if (enemy.charging) {
      drawStarSparkle(ctx, x - 2, y + 4, this.animTime * 6, palette.accent);
      drawStarSparkle(ctx, x + w + 2, y + 4, this.animTime * 6 + 1, palette.accent);
    }
  }
}
