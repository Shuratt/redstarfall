/**
 * Canvas HUD & Thematic Battle Scene Renderer (160x144 Game Boy Canvas).
 * Dependencies: ids.js, pixel_fx.js.
 */
import { CANVAS_WIDTH, MAP_IDS } from '../data/ids.js';
import { CHAR_SPRITES } from '../data/sprites.js';
import { drawBattleBackground, drawDropShadow, drawGbFrame } from './pixel_fx.js';

export class HudRenderer {
  renderExploreHud(ctx, gameState, mapData, palette) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(0, 0, CANVAS_WIDTH, 12);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(0, 11, CANVAS_WIDTH, 1);

    ctx.fillStyle = palette.c0;
    ctx.font = '7px monospace';
    ctx.fillText(mapData.name.toUpperCase(), 4, 8);
    ctx.textAlign = 'right';
    ctx.fillText(`${gameState.gold}G`, CANVAS_WIDTH - 4, 8);
    ctx.textAlign = 'left';
  }

  renderBattleScene(ctx, battle, gameState, spriteRenderer, vfxManager, palette) {
    const isDungeon =
      gameState.player.mapId === MAP_IDS.SUNKEN_OBSERVATORY_1F ||
      gameState.player.mapId === MAP_IDS.SUNKEN_OBSERVATORY_2F;

    drawBattleBackground(ctx, isDungeon, battle.isBoss, spriteRenderer.animTime, palette);

    // Enemies across top-center
    const count = battle.enemies.length;
    const spacing = Math.floor(CANVAS_WIDTH / (count + 1));
    battle.enemies.forEach((enemy, idx) => {
      const cx = spacing * (idx + 1);
      const cy = enemy.isBoss ? 31 : 38;
      vfxManager.setTargetPos(enemy.uid, cx, cy);
      if (enemy.hp <= 0) return;
      spriteRenderer.drawBattleEnemy(ctx, enemy, cx, cy, palette);

      // Enemy HP bar above sprite so it never overlaps feet/shadow
      const barW = enemy.isBoss ? 44 : 28;
      const bx = (cx - barW / 2) | 0;
      const by = enemy.isBoss ? 7 : 12;
      ctx.fillStyle = palette.c3;
      ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(bx, by, barW, 3);
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = enemy.isBoss ? palette.accent : palette.c2;
      ctx.fillRect(bx, by, Math.round(barW * ratio), 3);
    });

    // Party sprites along lower arena
    battle.allies.forEach((ally, idx) => {
      const ax = 22 + idx * 46;
      const ay = 76;
      vfxManager.setTargetPos(ally.uid, ax + 8, ay + 8);
      if (ally.ref.hp <= 0) return;
      const mat = CHAR_SPRITES[ally.ref.id] || CHAR_SPRITES.KAEL;
      drawDropShadow(ctx, ax + 8, ay + 15, 5, 2, palette.c2);
      spriteRenderer.drawMatrix(ctx, `C_${ally.ref.id}`, mat, ax, ay, palette);
    });

    // Framed Game Boy battle log box
    drawGbFrame(ctx, 2, 100, CANVAS_WIDTH - 4, 42, palette);
    ctx.fillStyle = palette.c3;
    ctx.font = '7px monospace';
    const logs = battle.logs.slice(-2);
    let row = 0;
    for (const line of logs) {
      if (row >= 3) break;
      if (line.length <= 23) {
        ctx.fillText(line, 8, 112 + row * 10);
        row++;
      } else {
        ctx.fillText(line.slice(0, 23), 8, 112 + row * 10);
        row++;
        if (row < 3) {
          ctx.fillText(line.slice(23, 46).trimStart(), 8, 112 + row * 10);
          row++;
        }
      }
    }
  }
}
