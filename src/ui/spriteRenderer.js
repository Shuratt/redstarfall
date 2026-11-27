/**
 * High-Detail 4-Tone Pixel-Art Sprite & Tilemap Renderer (320x288 Game Boy Canvas, 32x32 Tiles).
 * Compiles layered pixel assets from hdSpriteLibrary.js into offscreen caches per palette.
 * Dependencies: ids.js, hdSpriteLibrary.js, pixel_fx.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, MAP_IDS, TILE_SIZE } from '../data/ids.js';
import { buildHdCharacter, buildHdEnemy, buildHdTile } from './hdSpriteLibrary.js';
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

  _getTile(kind, palette) {
    const key = `${palette.id}:TILE:${kind}`;
    if (!this._cache.has(key)) this._cache.set(key, buildHdTile(kind, palette));
    return this._cache.get(key);
  }

  _getChar(charId, frame, palette, equipment = {}) {
    const f = frame % 4;  // 4-frame walk cycle
    const eqKey = `${equipment.weapon || ''}:${equipment.armor || ''}:${equipment.accessory || ''}`;
    const key = `${palette.id}:CHAR:${charId}:${f}:${eqKey}`;
    if (!this._cache.has(key)) this._cache.set(key, buildHdCharacter(charId, f, palette, equipment));
    return this._cache.get(key);
  }

  _getEnemy(spriteKey, palette, animFrame = 0) {
    const af = animFrame % 2;
    const key = `${palette.id}:ENEMY:${spriteKey}:${af}`;
    if (!this._cache.has(key)) this._cache.set(key, buildHdEnemy(spriteKey, palette, af));
    return this._cache.get(key);
  }

  renderWorld(ctx, gameState, mapData, puzzleSystem, palette, atmosphere = null) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const isDungeon =
      mapData.id === MAP_IDS.SUNKEN_OBSERVATORY_1F || mapData.id === MAP_IDS.SUNKEN_OBSERVATORY_2F;
    const shadow = atmosphere ? atmosphere.getShadowParams() : { dx: 2, len: 3 };
    const lightSources = [];

    const camX = Math.max(
      0,
      Math.min(mapData.width * TILE_SIZE - CANVAS_WIDTH, gameState.player.x * TILE_SIZE - CANVAS_WIDTH / 2 + 16)
    ) | 0;
    const rawCamY = Math.max(
      0,
      Math.min(mapData.height * TILE_SIZE - CANVAS_HEIGHT, gameState.player.y * TILE_SIZE - CANVAS_HEIGHT / 2 + 16)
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

    for (const st of mapData.structures || []) {
      const sx = st.x * TILE_SIZE - camX;
      const sy = st.y * TILE_SIZE - camY;
      if (st.type === 'HOUSE') {
        this.drawHouse(ctx, sx, sy, palette);
        lightSources.push({ x: sx + 26, y: sy + 64, radius: 42 }); // Warm cottage window light
      } else if (st.type === 'TENT') {
        this.drawTent(ctx, sx, sy, palette);
      }
    }

    for (const p of mapData.puzzles || []) {
      const sx = p.x * TILE_SIZE - camX;
      const sy = p.y * TILE_SIZE - camY;
      if (p.type === 'BLOCK') {
        const pos = puzzleSystem.getBlockPos(gameState, mapData.id, p);
        ctx.drawImage(this._getTile('BLOCK', palette), pos.x * TILE_SIZE - camX, pos.y * TILE_SIZE - camY);
      } else if (p.type === 'PLATE') {
        const active = (gameState.puzzleStates[p.group] || []).includes(p.id);
        this._drawPlate(ctx, sx, sy, active, palette);
      } else if (p.type === 'SWITCH') {
        const active = (gameState.puzzleStates[p.group] || []).includes(p.id);
        this._drawSwitch(ctx, sx, sy, active, palette);
      } else if (p.type === 'PEDESTAL') {
        const lit = gameState.flags[p.flag] || (gameState.puzzleStates.obs2fSequence || []).includes(p.id);
        this._drawPedestal(ctx, sx, sy, p.id, lit, palette);
      }
    }

    for (const chest of mapData.chests || []) {
      const opened = gameState.openedChests.includes(chest.id);
      ctx.drawImage(
        this._getTile(opened ? 'CHEST_OPEN' : 'CHEST_CLOSED', palette),
        chest.x * TILE_SIZE - camX,
        chest.y * TILE_SIZE - camY
      );
    }

    const frame = Math.floor(this.animTime * 4) % 4;  // 4-frame walk
    for (const npc of mapData.npcs || []) {
      if (npc.hideIfFlag && gameState.flags[npc.hideIfFlag]) continue;
      const nx = npc.x * TILE_SIZE - camX;
      const ny = npc.y * TILE_SIZE - camY;
      this._drawEntity(ctx, npc.sprite, nx, ny, frame, palette, shadow);
      if (npc.sprite === 'CRYSTAL' || npc.sprite === 'SPRING') {
        lightSources.push({ x: nx + 16, y: ny + 16, radius: 52 });
      }
    }

    // Player with directional shadow & equipment-reactive 2-frame sprite
    const px = gameState.player.x * TILE_SIZE - camX;
    const py = gameState.player.y * TILE_SIZE - camY;
    const leaderEquip = gameState.party?.[0]?.equipment || {};
    drawDropShadow(ctx, px + 16 + shadow.dx, py + 29, 9, shadow.len, palette.c2);
    ctx.drawImage(this._getChar('KAEL', frame, palette, leaderEquip), px, py);
    lightSources.push({ x: px + 16, y: py + 16, radius: 64 });

    if (atmosphere) {
      atmosphere.renderParticles(ctx, mapData.id, palette);
      atmosphere.renderLighting(ctx, isDungeon, lightSources, palette);
    }
  }

  _drawTile(ctx, ch, tx, ty, sx, sy, gameState, mapData, isDungeon, palette) {
    const isAlt = (tx * 3 + ty * 7) % 2 === 1;
    const baseKind = isDungeon ? 'DUNGEON_FLOOR' : isAlt ? 'GRASS_B' : 'GRASS_A';
    ctx.drawImage(this._getTile(baseKind, palette), sx, sy);

    const tileMap = {
      ',': 'PATH',
      T: 'PINE',
      R: 'BOULDER',
      '-': 'FENCE_H',
      '|': 'FENCE_V',
      '=': 'BENCH',
      S: 'STAIRS',
    };
    if (tileMap[ch]) {
      const sway = ch === 'T' ? Math.round(Math.sin(this.animTime * 2.2 + tx) * 1) : 0;
      ctx.drawImage(this._getTile(tileMap[ch], palette), sx + sway, sy);
    } else if (ch === '#' || ch === 'F') {
      const sway = !isDungeon ? Math.round(Math.sin(this.animTime * 2.0 + tx + ty) * 1) : 0;
      ctx.drawImage(this._getTile(isDungeon ? 'DUNGEON_WALL' : 'TREE', palette), sx + sway, sy);
      if (ch === 'F') {
        ctx.fillStyle = palette.c0;
        ctx.fillRect(sx + 14, sy + 28, 4, 3);
      }
    } else if (ch === 'D') {
      const door = (mapData.doors || []).find((d) => d.x === tx && d.y === ty);
      if (!door || !gameState.flags[door.flag]) ctx.drawImage(this._getTile('DOOR', palette), sx, sy);
    } else if (ch === 'B') {
      const barrier = (mapData.barriers || []).find((b) => b.x === tx && b.y === ty);
      if (!barrier || !gameState.flags[barrier.flag]) {
        ctx.fillStyle = palette.c3;
        ctx.fillRect(sx + 2, sy + 2, 28, 28);
        const pulse = Math.floor(this.animTime * 4) % 2;
        ctx.fillStyle = palette.accent;
        ctx.fillRect(sx + 5 + pulse * 2, sy + 5, 22 - pulse * 4, 22);
        drawStarSparkle(ctx, sx + 16, sy + 16, this.animTime * 5, palette.c0);
      }
    } else if (ch === 'C') {
      const sw = (mapData.secretWalls || []).find((s) => s.x === tx && s.y === ty);
      if (!sw || !gameState.flags[sw.flag]) ctx.drawImage(this._getTile('CRACKED_WALL', palette), sx, sy);
    }
  }

  drawHouse(ctx, sx, sy, palette) {
    const x = sx | 0;
    const y = sy | 0;
    // ── 96×96 High-Detail Cottage ──

    // Drop shadow under structure
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 6, y + 90, 86, 6);

    // Chimney stack (top-right)
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 70, y + 8, 10, 32);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 71, y + 9, 8, 30);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 71, y + 9, 8, 3);  // chimney cap
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x + 73, y + 10, 4, 1);

    // Pitched Roof — tile rows from apex downward
    for (let row = 0; row < 38; row++) {
      const inset = Math.max(0, 38 - row);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(x + inset, y + row, 96 - inset * 2, 1);
      if (row > 4) {
        // Shingle c2 band with rib lines
        ctx.fillStyle = palette.c2;
        ctx.fillRect(x + inset + 3, y + row, 90 - inset * 2, 1);
        ctx.fillStyle = palette.c3;
        for (let rx = x + inset + 8; rx < x + 90 - inset; rx += 10) {
          ctx.fillRect(rx, y + row, 2, 1);
        }
        // Shingle overhang highlight every 4 rows
        if (row % 4 === 0) {
          ctx.fillStyle = palette.c1;
          ctx.fillRect(x + inset + 3, y + row, 90 - inset * 2, 1);
        }
      }
      if (row >= 32) {
        // Gable trim c0
        ctx.fillStyle = palette.c0;
        ctx.fillRect(x + inset + 1, y + row, 4, 1);
        ctx.fillRect(x + 91 - inset, y + row, 4, 1);
      }
    }

    // Under-eave deep shadow
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 4, y + 38, 88, 8);

    // Clapboard walls
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x + 8, y + 44, 80, 46);
    // Horizontal clapboard highlight strips
    ctx.fillStyle = palette.c0;
    for (let wy = y + 48; wy < y + 88; wy += 7) {
      ctx.fillRect(x + 8, wy, 80, 2);
    }
    // Vertical corner shadows
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 8, y + 44, 4, 46);
    ctx.fillRect(x + 84, y + 44, 4, 46);

    // Left window with shutter + flower box
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 14, y + 54, 24, 22);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 10, y + 54, 4, 22); // left shutter
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x + 11, y + 56, 2, 18);
    for (let sl = y + 57; sl < y + 72; sl += 4) ctx.fillRect(x + 11, sl, 2, 2);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 16, y + 56, 20, 16);  // window pane
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x + 25, y + 56, 2, 16);
    ctx.fillRect(x + 16, y + 63, 20, 2);
    // Flower box
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 14, y + 76, 24, 6);
    ctx.fillStyle = palette.c0;
    for (const fpos of [16, 20, 24, 28, 32]) {
      ctx.fillRect(x + fpos, y + 74, 2, 2);
    }
    ctx.fillStyle = palette.accent;
    for (const fpos of [17, 25]) ctx.fillRect(x + fpos, y + 73, 2, 2);

    // Paneled Wooden Door (right half)
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 48, y + 52, 32, 38);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 51, y + 55, 26, 34);
    // Door panels
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x + 53, y + 57, 10, 8);
    ctx.fillRect(x + 65, y + 57, 10, 8);
    ctx.fillRect(x + 53, y + 68, 10, 14);
    ctx.fillRect(x + 65, y + 68, 10, 14);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 54, y + 58, 8, 6);
    ctx.fillRect(x + 66, y + 58, 8, 6);
    // Doorknob
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 71, y + 76, 4, 4);
    // Door step
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 48, y + 88, 32, 4);
    ctx.fillStyle = palette.c1;
    ctx.fillRect(x + 49, y + 88, 30, 2);
  }

  drawTent(ctx, sx, sy, palette) {
    const x = sx | 0;
    const y = sy | 0;
    // ── 64×64 High-Detail A-Frame Tent ──

    // Ground peg shadows
    for (const gpx of [x + 4, x + 60]) {
      ctx.fillStyle = palette.c3;
      ctx.fillRect(gpx, y + 56, 4, 6);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(gpx + 1, y + 57, 2, 4);
    }
    // Guy ropes: from apex to pegs
    ctx.fillStyle = palette.c2;
    // Left rope
    for (let r = 0; r < 14; r++) {
      ctx.fillRect(x + 32 - Math.round(r * 2.0), y + 2 + Math.round(r * 3.7), 1, 1);
    }
    // Right rope
    for (let r = 0; r < 14; r++) {
      ctx.fillRect(x + 32 + Math.round(r * 2.0), y + 2 + Math.round(r * 3.7), 1, 1);
    }

    // Tent body — triangular profile
    for (let row = 0; row < 58; row++) {
      const half = Math.min(30, 3 + Math.floor(row * 0.52));
      ctx.fillStyle = palette.c3;
      ctx.fillRect(x + 32 - half, y + row, half * 2, 1);
      if (row > 4 && row < 54) {
        // Left face (lighter)
        ctx.fillStyle = palette.c1;
        ctx.fillRect(x + 32 - half + 2, y + row, half - 2, 1);
        // Right face (darker)
        ctx.fillStyle = palette.c2;
        ctx.fillRect(x + 32, y + row, half - 2, 1);
        // Fabric fold lines every 8 rows
        if (row % 8 === 0) {
          ctx.fillStyle = palette.c0;
          ctx.fillRect(x + 32 - half + 4, y + row, Math.max(2, half - 6), 1);
        }
      }
    }
    // Apex spike / pole tip
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 31, y, 2, 4);

    // Door flap (left half opens)
    ctx.fillStyle = palette.c3;
    ctx.fillRect(x + 24, y + 36, 8, 22);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(x + 26, y + 40, 6, 16);
    // Door tie knot
    ctx.fillStyle = palette.c2;
    ctx.fillRect(x + 29, y + 36, 2, 4);
  }

  _drawPlate(ctx, sx, sy, active, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 4, sy + 4, 24, 24);
    ctx.fillStyle = active ? palette.accent : palette.c2;
    ctx.fillRect(sx + 6, sy + 6, 20, 20);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(sx + 12, sy + 12, 8, 8);
  }

  _drawSwitch(ctx, sx, sy, active, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 6, sy + 6, 20, 20);
    ctx.fillStyle = active ? palette.accent : palette.c1;
    ctx.fillRect(sx + 10, sy + 10, 12, 12);
  }

  _drawPedestal(ctx, sx, sy, id, lit, palette) {
    drawDropShadow(ctx, sx + 16, sy + 28, 10, 3, palette.c2);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(sx + 6, sy + 10, 20, 18);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(sx + 8, sy + 12, 16, 14);
    ctx.fillStyle = lit ? palette.accent : palette.c0;
    ctx.fillRect(sx + 10, sy + 4, 12, 7);
    ctx.fillStyle = palette.c0;
    ctx.font = 'bold 10px monospace';
    ctx.fillText(id[0], sx + 13, sy + 23);
  }

  _drawEntity(ctx, sprite, sx, sy, frame, palette) {
    if (sprite === 'CRYSTAL') {
      const bob = Math.floor(Math.sin(this.animTime * 4) * 3);
      drawDropShadow(ctx, sx + 16, sy + 28, 8, 3, palette.c2);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 10, sy + 4 + bob, 12, 22);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx + 12, sy + 7 + bob, 8, 16);
      drawStarSparkle(ctx, sx + 16, sy + 14 + bob, this.animTime * 4, palette.c0);
      return;
    }
    if (sprite === 'SPRING') {
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 2, sy + 4, 28, 24);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 4, sy + 6, 24, 20);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 8, sy + 10, 16, 12);
      drawStarSparkle(ctx, sx + 16, sy + 16, this.animTime * 3, palette.c2);
      return;
    }
    if (sprite === 'SIGN') {
      drawDropShadow(ctx, sx + 16, sy + 28, 8, 2, palette.c2);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(sx + 4, sy + 4, 24, 16);
      ctx.fillRect(sx + 14, sy + 20, 4, 8);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(sx + 7, sy + 7, 18, 10);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(sx + 9, sy + 10, 14, 2);
      ctx.fillRect(sx + 9, sy + 14, 10, 2);
      return;
    }
    if (sprite === 'LYRA' || sprite === 'BRAM') {
      drawDropShadow(ctx, sx + 16, sy + 29, 9, 3, palette.c2);
      ctx.drawImage(this._getChar(sprite, frame, palette), sx, sy);
      return;
    }
    if (sprite === 'MALAKOR' || sprite === 'AUTOMATON') {
      const img = this._getEnemy(sprite, palette);
      ctx.drawImage(img, sx + 16 - Math.floor(img.width / 2), sy + 16 - Math.floor(img.height / 2));
      return;
    }
    drawDropShadow(ctx, sx + 16, sy + 29, 9, 3, palette.c2);
    ctx.drawImage(this._getChar('NPC', frame, palette), sx, sy);
  }

  drawBattleEnemy(ctx, enemy, cx, cy, palette) {
    const bob = Math.round(Math.sin(this.animTime * 3.5 + cx) * 3);
    const af = Math.floor(this.animTime * 2) % 2;
    const img = this._getEnemy(enemy.sprite, palette, af);
    const scale = enemy.isBoss ? 1.5 : 1.25;
    const w = (img.width * scale) | 0;
    const h = (img.height * scale) | 0;
    const x = (cx - w / 2) | 0;
    const y = (cy - h / 2 + bob) | 0;

    drawDropShadow(ctx, cx, (cy + h / 2 - 2) | 0, Math.floor(w * 0.42), enemy.isBoss ? 5 : 4, palette.c2);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, x, y, w, h);

    if (enemy.charging) {
      drawStarSparkle(ctx, x - 4, y + 8, this.animTime * 6, palette.accent);
      drawStarSparkle(ctx, x + w + 4, y + 8, this.animTime * 6 + 1, palette.accent);
    }
  }
}

