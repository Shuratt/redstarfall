/**
 * Procedural Pixel-Art Sprite & Tilemap Renderer (160x144 Game Boy Canvas).
 * Dependencies: ids.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, TILE_SIZE } from '../data/ids.js';

export class SpriteRenderer {
  constructor() {
    this.animTime = 0;
  }

  update(dt) {
    this.animTime += dt;
  }

  renderWorld(ctx, gameState, mapData, puzzleSystem, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const camX = Math.max(
      0,
      Math.min(mapData.width * TILE_SIZE - CANVAS_WIDTH, gameState.player.x * TILE_SIZE - CANVAS_WIDTH / 2 + 8)
    ) | 0;
    const camY = Math.max(
      0,
      Math.min(mapData.height * TILE_SIZE - CANVAS_HEIGHT, gameState.player.y * TILE_SIZE - CANVAS_HEIGHT / 2 + 8)
    ) | 0;

    const startCol = Math.floor(camX / TILE_SIZE);
    const endCol = Math.min(mapData.width - 1, startCol + 11);
    const startRow = Math.floor(camY / TILE_SIZE);
    const endRow = Math.min(mapData.height - 1, startRow + 10);

    for (let ty = startRow; ty <= endRow; ty++) {
      for (let tx = startCol; tx <= endCol; tx++) {
        const sx = tx * TILE_SIZE - camX;
        const sy = ty * TILE_SIZE - camY;
        const ch = mapData.grid[ty][tx];
        this._drawTile(ctx, ch, tx, ty, sx, sy, gameState, mapData, palette);
      }
    }

    // Puzzles (switches, plates, pedestals, blocks)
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

  _drawTile(ctx, ch, tx, ty, sx, sy, gameState, mapData, palette) {
    // Base floor
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

    if (ch === '.') {
      ctx.fillStyle = palette.c1;
      if ((tx + ty) % 2 === 0) {
        ctx.fillRect(sx + 3, sy + 5, 2, 1);
        ctx.fillRect(sx + 10, sy + 11, 2, 1);
      }
    } else if (ch === ',') {
      ctx.fillStyle = palette.c1;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 2, sy + 2, 3, 2);
      ctx.fillRect(sx + 10, sy + 10, 3, 2);
    } else if (ch === '#' || ch === 'F') {
      // Tree / Wall
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 3, sy + 3, 10, 9);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(sx + 5, sy + 4, 4, 3);
      if (ch === 'F') {
        // Subtle pixel hint for illusory tree
        ctx.fillStyle = palette.c0;
        ctx.fillRect(sx + 7, sy + 13, 2, 2);
      }
    } else if (ch === 'S') {
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 2, sy + 2, 12, 12);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 4, sy + 4, 8, 2);
      ctx.fillRect(sx + 4, sy + 8, 8, 2);
      ctx.fillRect(sx + 4, sy + 12, 8, 2);
    } else if (ch === 'D') {
      const door = (mapData.doors || []).find((d) => d.x === tx && d.y === ty);
      if (door && gameState.flags[door.flag]) return;
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 2, sy + 2, 12, 12);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 10, sy + 7, 2, 3);
    } else if (ch === 'B') {
      const barrier = (mapData.barriers || []).find((b) => b.x === tx && b.y === ty);
      if (barrier && gameState.flags[barrier.flag]) return;
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = palette.accent;
      const pulse = Math.floor(this.animTime * 4) % 2;
      ctx.fillRect(sx + 3 + pulse, sy + 3, 10 - pulse * 2, 10);
    } else if (ch === 'C') {
      const sw = (mapData.secretWalls || []).find((s) => s.x === tx && s.y === ty);
      if (sw && gameState.flags[sw.flag]) return;
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = palette.c3;
      // Visible crack line
      ctx.fillRect(sx + 6, sy + 3, 2, 4);
      ctx.fillRect(sx + 8, sy + 7, 2, 4);
      ctx.fillRect(sx + 6, sy + 11, 2, 3);
    }
  }

  _drawChest(ctx, sx, sy, opened, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 2, sy + 4, 12, 10);
    ctx.fillStyle = opened ? palette.c1 : palette.c2;
    ctx.fillRect(sx + 3, sy + 5, 10, 8);
    ctx.fillStyle = opened ? palette.c3 : palette.accent;
    ctx.fillRect(sx + 7, sy + 8, 2, 3);
  }

  _drawBlock(ctx, sx, sy, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 1, sy + 1, 14, 14);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(sx + 3, sy + 3, 10, 10);
    ctx.fillStyle = palette.c1;
    ctx.fillRect(sx + 5, sy + 5, 6, 6);
  }

  _drawPlate(ctx, sx, sy, active, palette) {
    ctx.fillStyle = active ? palette.accent : palette.c2;
    ctx.fillRect(sx + 2, sy + 2, 12, 12);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 5, sy + 5, 6, 6);
  }

  _drawSwitch(ctx, sx, sy, active, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 3, sy + 3, 10, 10);
    ctx.fillStyle = active ? palette.accent : palette.c1;
    ctx.fillRect(sx + 5, sy + 5, 6, 6);
  }

  _drawPedestal(ctx, sx, sy, id, lit, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 3, sy + 4, 10, 11);
    ctx.fillStyle = lit ? palette.accent : palette.c1;
    ctx.fillRect(sx + 5, sy + 2, 6, 5);
    ctx.fillStyle = palette.c0;
    ctx.font = '6px monospace';
    ctx.fillText(id[0], sx + 6, sy + 13);
  }

  _drawPlayer(ctx, sx, sy, facing, palette) {
    // Cape / body
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 4, sy + 2, 8, 12);
    // Face
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 5, sy + 4, 6, 5);
    // Crimson headband
    ctx.fillStyle = palette.accent;
    ctx.fillRect(sx + 4, sy + 3, 8, 2);
    // Eyes based on facing
    ctx.fillStyle = palette.c3;
    if (facing === 'DOWN') {
      ctx.fillRect(sx + 6, sy + 6, 1, 2);
      ctx.fillRect(sx + 9, sy + 6, 1, 2);
    } else if (facing === 'LEFT') {
      ctx.fillRect(sx + 5, sy + 6, 2, 2);
    } else if (facing === 'RIGHT') {
      ctx.fillRect(sx + 9, sy + 6, 2, 2);
    }
    // Sword hilt
    ctx.fillStyle = palette.c2;
    ctx.fillRect(sx + 12, sy + 8, 2, 5);
  }

  _drawEntity(ctx, sprite, sx, sy, palette) {
    if (sprite === 'CRYSTAL') {
      const bob = Math.floor(Math.sin(this.animTime * 4) * 1.5);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 5, sy + 2 + bob, 6, 11);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 6, sy + 4 + bob, 4, 7);
      return;
    }
    if (sprite === 'SPRING') {
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 2, sy + 3, 12, 10);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 4, sy + 5, 8, 6);
      return;
    }
    if (sprite === 'SIGN') {
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 3, sy + 3, 10, 7);
      ctx.fillRect(sx + 7, sy + 10, 2, 4);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 5, sy + 5, 6, 3);
      return;
    }
    if (sprite === 'MALAKOR' || sprite === 'AUTOMATON') {
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 2, sy + 1, 12, 14);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 5, sy + 4, 6, 4);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 6, sy + 5, 1, 2);
      ctx.fillRect(sx + 9, sy + 5, 1, 2);
      return;
    }

    // Generic humanoid NPC / Ally
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 4, sy + 2, 8, 12);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 5, sy + 4, 6, 5);
    ctx.fillStyle = sprite === 'LYRA' || sprite === 'NPC_HEALER' ? palette.c1 : palette.c2;
    ctx.fillRect(sx + 4, sy + 9, 8, 5);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 6, sy + 6, 1, 2);
    ctx.fillRect(sx + 9, sy + 6, 1, 2);
  }

  drawBattleEnemy(ctx, enemy, cx, cy, palette) {
    const bob = Math.round(Math.sin(this.animTime * 3 + cx) * 1.5);
    const size = enemy.isBoss ? 28 : 20;
    const x = (cx - size / 2) | 0;
    const y = (cy - size / 2 + bob) | 0;

    ctx.fillStyle = palette.c3;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = enemy.isBoss ? palette.accent : palette.c2;
    ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
    ctx.fillStyle = palette.c0;
    const eyeY = y + Math.floor(size * 0.35);
    ctx.fillRect(x + 5, eyeY, 3, 3);
    ctx.fillRect(x + size - 8, eyeY, 3, 3);
    if (enemy.charging) {
      ctx.fillStyle = palette.accent;
      ctx.fillRect(x - 2, y - 4, size + 4, 2);
    }
  }
}
