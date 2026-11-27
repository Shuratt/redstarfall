/**
 * Procedural Pixel-Art Sprite & Tilemap Renderer (160x144 Game Boy Canvas).
 * Features 4-tone dithering, 1px dark outlines, drop shadows, and detailed boss art.
 * Dependencies: ids.js, pixel_fx.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, MAP_IDS, TILE_SIZE } from '../data/ids.js';
import { drawDropShadow, drawStarSparkle } from './pixel_fx.js';

export class SpriteRenderer {
  constructor() {
    this.animTime = 0;
    this.cameraOffsetY = 0;
  }

  update(dt) {
    this.animTime += dt;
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

    // Puzzles
    for (const p of mapData.puzzles || []) {
      if (p.type === 'BLOCK') {
        const pos = puzzleSystem.getBlockPos(gameState, mapData.id, p);
        this._drawBlock(ctx, pos.x * TILE_SIZE - camX, pos.y * TILE_SIZE - camY, palette);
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

    // Chests
    for (const chest of mapData.chests || []) {
      const opened = gameState.openedChests.includes(chest.id);
      this._drawChest(ctx, chest.x * TILE_SIZE - camX, chest.y * TILE_SIZE - camY, opened, palette);
    }

    // NPCs
    for (const npc of mapData.npcs || []) {
      if (npc.hideIfFlag && gameState.flags[npc.hideIfFlag]) continue;
      this._drawEntity(ctx, npc.sprite, npc.x * TILE_SIZE - camX, npc.y * TILE_SIZE - camY, palette);
    }

    // Player
    this._drawPlayer(
      ctx,
      gameState.player.x * TILE_SIZE - camX,
      gameState.player.y * TILE_SIZE - camY,
      gameState.player.facing,
      palette
    );
  }

  _drawTile(ctx, ch, tx, ty, sx, sy, gameState, mapData, isDungeon, palette) {
    ctx.fillStyle = isDungeon ? palette.c1 : palette.c0;
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

    if (ch === '.') {
      if (isDungeon) {
        // Stone floor tile seams & subtle dither
        ctx.fillStyle = palette.c2;
        if ((tx + ty) % 2 === 0) {
          ctx.fillRect(sx, sy, TILE_SIZE, 1);
          ctx.fillRect(sx, sy, 1, TILE_SIZE);
        }
        if ((tx * 3 + ty) % 5 === 0) {
          ctx.fillRect(sx + 5, sy + 6, 3, 1);
          ctx.fillRect(sx + 9, sy + 11, 2, 1);
        }
      } else {
        // Overworld grass tufts
        ctx.fillStyle = palette.c1;
        if ((tx + ty) % 2 === 0) {
          ctx.fillRect(sx + 3, sy + 5, 2, 2);
          ctx.fillRect(sx + 6, sy + 6, 1, 2);
          ctx.fillRect(sx + 10, sy + 11, 2, 2);
        } else if ((tx * 5 + ty) % 7 === 0) {
          ctx.fillStyle = palette.c2;
          ctx.fillRect(sx + 7, sy + 8, 2, 2);
        }
      }
    } else if (ch === ',') {
      // Cobblestone path
      ctx.fillStyle = palette.c1;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 2, sy + 2, 5, 4);
      ctx.fillRect(sx + 9, sy + 3, 5, 4);
      ctx.fillRect(sx + 3, sy + 9, 5, 5);
      ctx.fillRect(sx + 10, sy + 10, 4, 4);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 2, sy + 6, 5, 1);
      ctx.fillRect(sx + 9, sy + 7, 5, 1);
    } else if (ch === '#' || ch === 'F') {
      if (isDungeon) {
        // Dungeon brick wall with mortar & top bevel
        ctx.fillStyle = palette.c3;
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = palette.c2;
        ctx.fillRect(sx + 1, sy + 1, 14, 6);
        ctx.fillRect(sx + 1, sy + 9, 6, 6);
        ctx.fillRect(sx + 9, sy + 9, 6, 6);
        ctx.fillStyle = palette.c1;
        ctx.fillRect(sx + 2, sy + 2, 12, 1);
      } else {
        // Lush 4-tone tree canopy + trunk + drop shadow
        ctx.fillStyle = palette.c2;
        ctx.fillRect(sx + 2, sy + 12, 12, 3);
        ctx.fillStyle = palette.c3;
        ctx.fillRect(sx + 2, sy + 1, 12, 12);
        ctx.fillRect(sx + 1, sy + 3, 14, 8);
        ctx.fillStyle = palette.c2;
        ctx.fillRect(sx + 3, sy + 2, 10, 9);
        ctx.fillStyle = palette.c1;
        ctx.fillRect(sx + 4, sy + 3, 4, 4);
        ctx.fillRect(sx + 9, sy + 4, 3, 3);
        ctx.fillStyle = palette.c3;
        ctx.fillRect(sx + 6, sy + 12, 4, 4);
        if (ch === 'F') {
          // Subtle petal/gap hint for illusory tree
          ctx.fillStyle = palette.c0;
          ctx.fillRect(sx + 7, sy + 14, 2, 2);
        }
      }
    } else if (ch === 'S') {
      // Stairs / Warp pad
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 3, sy + 3, 10, 2);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(sx + 3, sy + 7, 10, 2);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 3, sy + 11, 10, 2);
    } else if (ch === 'D') {
      const door = (mapData.doors || []).find((d) => d.x === tx && d.y === ty);
      if (door && gameState.flags[door.flag]) return;
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 2, sy + 1, 12, 14);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 2, sy + 5, 12, 2);
      ctx.fillRect(sx + 2, sy + 10, 12, 2);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 10, sy + 7, 2, 3);
    } else if (ch === 'B') {
      const barrier = (mapData.barriers || []).find((b) => b.x === tx && b.y === ty);
      if (barrier && gameState.flags[barrier.flag]) return;
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      const pulse = Math.floor(this.animTime * 4) % 2;
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 2 + pulse, sy + 2, 12 - pulse * 2, 12);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 6, sy + 4, 4, 8);
    } else if (ch === 'C') {
      const sw = (mapData.secretWalls || []).find((s) => s.x === tx && s.y === ty);
      if (sw && gameState.flags[sw.flag]) return;
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 6, sy + 2, 2, 4);
      ctx.fillRect(sx + 8, sy + 6, 2, 4);
      ctx.fillRect(sx + 5, sy + 10, 3, 4);
    }
  }

  _drawChest(ctx, sx, sy, opened, palette) {
    drawDropShadow(ctx, sx + 8, sy + 14, 6, 2, palette.c2);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 2, sy + 3, 12, 11);
    ctx.fillStyle = opened ? palette.c1 : palette.c2;
    ctx.fillRect(sx + 3, sy + 4, 10, 9);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 3, sy + 7, 10, 1);
    ctx.fillStyle = opened ? palette.c3 : palette.accent;
    ctx.fillRect(sx + 7, sy + 6, 2, 4);
  }

  _drawBlock(ctx, sx, sy, palette) {
    drawDropShadow(ctx, sx + 8, sy + 15, 6, 1, palette.c3);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 1, sy + 1, 14, 14);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(sx + 2, sy + 2, 12, 12);
    ctx.fillStyle = palette.c1;
    ctx.fillRect(sx + 3, sy + 3, 10, 8);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 4, sy + 4, 4, 2);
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

  _drawPlayer(ctx, sx, sy, facing, palette) {
    const bob = Math.floor(this.animTime * 4) % 2;
    drawDropShadow(ctx, sx + 8, sy + 14, 5, 2, palette.c2);
    // Dark outline silhouette
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 4, sy + 1 + bob, 8, 13);
    ctx.fillRect(sx + 3, sy + 4 + bob, 10, 8);
    // Crimson headband
    ctx.fillStyle = palette.accent;
    ctx.fillRect(sx + 4, sy + 3 + bob, 8, 2);
    // Face
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 5, sy + 5 + bob, 6, 4);
    // Tunic
    ctx.fillStyle = palette.c2;
    ctx.fillRect(sx + 4, sy + 9 + bob, 8, 4);
    // Eyes
    ctx.fillStyle = palette.c3;
    if (facing === 'DOWN') {
      ctx.fillRect(sx + 6, sy + 6 + bob, 1, 2);
      ctx.fillRect(sx + 9, sy + 6 + bob, 1, 2);
    } else if (facing === 'LEFT') {
      ctx.fillRect(sx + 5, sy + 6 + bob, 2, 2);
    } else if (facing === 'RIGHT') {
      ctx.fillRect(sx + 9, sy + 6 + bob, 2, 2);
    }
    // Sword hilt
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 12, sy + 7 + bob, 2, 5);
  }

  _drawEntity(ctx, sprite, sx, sy, palette) {
    if (sprite === 'CRYSTAL') {
      const bob = Math.floor(Math.sin(this.animTime * 4) * 1.5);
      drawDropShadow(ctx, sx + 8, sy + 14, 4, 1, palette.c2);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 5, sy + 2 + bob, 6, 11);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 6, sy + 4 + bob, 4, 7);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 7, sy + 5 + bob, 1, 4);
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
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 5, sy + 5, 6, 1);
      return;
    }
    if (sprite === 'MALAKOR' || sprite === 'AUTOMATON') {
      drawDropShadow(ctx, sx + 8, sy + 15, 6, 2, palette.c3);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 2, sy + 1, 12, 14);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 5, sy + 4, 6, 4);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 6, sy + 5, 1, 2);
      ctx.fillRect(sx + 9, sy + 5, 1, 2);
      return;
    }

    // Expressive NPC / Ally
    drawDropShadow(ctx, sx + 8, sy + 14, 5, 2, palette.c2);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 4, sy + 2, 8, 12);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 5, sy + 4, 6, 5);
    ctx.fillStyle = sprite === 'LYRA' || sprite === 'NPC_HEALER' ? palette.c1 : palette.c2;
    ctx.fillRect(sx + 4, sy + 9, 8, 4);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 6, sy + 6, 1, 2);
    ctx.fillRect(sx + 9, sy + 6, 1, 2);
    if (sprite === 'BRAM') {
      // Horned helm
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 3, sy + 2, 2, 2);
      ctx.fillRect(sx + 11, sy + 2, 2, 2);
    }
  }

  drawBattleEnemy(ctx, enemy, cx, cy, palette) {
    const bob = Math.round(Math.sin(this.animTime * 3.5 + cx) * 1.5);
    const x = cx | 0;
    const y = (cy + bob) | 0;

    if (enemy.sprite === 'MALAKOR') {
      drawDropShadow(ctx, x, cy + 19, 16, 3, palette.c3);
      // Tattered astral cloak & wings
      ctx.fillStyle = palette.c3;
      ctx.fillRect(x - 16, y - 10, 32, 24);
      ctx.fillRect(x - 10, y - 16, 20, 30);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(x - 13, y - 7, 26, 18);
      // Horned crown & crimson core
      ctx.fillStyle = palette.accent;
      ctx.fillRect(x - 6, y - 14, 12, 8);
      ctx.fillRect(x - 4, y + 1, 8, 8);
      // Glowing eyes
      ctx.fillStyle = palette.c0;
      ctx.fillRect(x - 4, y - 10, 2, 2);
      ctx.fillRect(x + 2, y - 10, 2, 2);
      if (enemy.charging) {
        drawStarSparkle(ctx, x - 14, y - 14, this.animTime * 6, palette.accent);
        drawStarSparkle(ctx, x + 14, y - 14, this.animTime * 6 + 1, palette.accent);
      }
      return;
    }

    if (enemy.sprite === 'AUTOMATON') {
      drawDropShadow(ctx, x, cy + 18, 14, 3, palette.c3);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(x - 14, y - 14, 28, 28);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(x - 11, y - 11, 22, 22);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(x - 8, y - 8, 16, 6);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(x - 4, y + 1, 8, 6);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(x - 5, y - 6, 3, 2);
      ctx.fillRect(x + 2, y - 6, 3, 2);
      return;
    }

    // Standard enemies (20x20 silhouette + detail)
    drawDropShadow(ctx, x, cy + 11, 9, 2, palette.c2);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x - 10, y - 9, 20, 18);
    ctx.fillStyle = enemy.sprite === 'WISP' ? palette.accent : palette.c2;
    ctx.fillRect(x - 8, y - 7, 16, 14);
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x - 6, y - 5, 6, 4);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x - 5, y - 2, 3, 3);
    ctx.fillRect(x + 2, y - 2, 3, 3);
  }
}
