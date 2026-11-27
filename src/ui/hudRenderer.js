/**
 * Canvas HUD & Thematic Battle Scene Renderer (320x288 Game Boy Canvas).
 * Dependencies: ids.js, pixel_fx.js.
 */
import { CANVAS_WIDTH, MAP_IDS } from '../data/ids.js';
import { drawBattleBackground, drawDropShadow, drawGbFrame } from './pixel_fx.js';

export class HudRenderer {
  renderExploreHud(ctx, gameState, mapData, palette, phaseName = 'DAY', atmosphere = null) {
    ctx.fillStyle = palette.c3;
    ctx.fillRect(0, 0, CANVAS_WIDTH, 22);
    ctx.fillStyle = palette.c2;
    ctx.fillRect(0, 21, CANVAS_WIDTH, 2);

    ctx.fillStyle = palette.c0;
    ctx.font = 'bold 12px monospace';
    ctx.fillText(mapData.name.toUpperCase(), 8, 15);
    ctx.textAlign = 'right';
    ctx.fillText(`${phaseName} · ${gameState.gold}G`, CANVAS_WIDTH - 8, 15);
    ctx.textAlign = 'left';

    // Sky glyph (sun/moon) + weather icon
    if (atmosphere) atmosphere.renderSkyGlyph(ctx, CANVAS_WIDTH - 32, 3, palette);
  }

  renderBattleScene(ctx, battle, gameState, spriteRenderer, vfxManager, palette) {
    const isDungeon =
      gameState.player.mapId === MAP_IDS.SUNKEN_OBSERVATORY_1F ||
      gameState.player.mapId === MAP_IDS.SUNKEN_OBSERVATORY_2F;

    drawBattleBackground(ctx, isDungeon, battle.isBoss, spriteRenderer.animTime, palette);

    const count = battle.enemies.length;
    const spacing = Math.floor(CANVAS_WIDTH / (count + 1));
    battle.enemies.forEach((enemy, idx) => {
      const cx = spacing * (idx + 1);
      const cy = enemy.isBoss ? 68 : 76;
      vfxManager.setTargetPos(enemy.uid, cx, cy);
      if (enemy.hp <= 0) return;
      spriteRenderer.drawBattleEnemy(ctx, enemy, cx, cy, palette);

      const barW = enemy.isBoss ? 88 : 56;
      const bx = (cx - barW / 2) | 0;
      const by = enemy.isBoss ? 12 : 22;
      ctx.fillStyle = palette.c3;
      ctx.fillRect(bx - 2, by - 2, barW + 4, 8);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(bx, by, barW, 4);
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = enemy.isBoss ? palette.accent : palette.c2;
      ctx.fillRect(bx, by, Math.round(barW * ratio), 4);
    });

    const frame = Math.floor(spriteRenderer.animTime * 4) % 4;  // 4-frame walk
    battle.allies.forEach((ally, idx) => {
      const ax = 44 + idx * 92;
      const ay = 148;
      vfxManager.setTargetPos(ally.uid, ax + 16, ay + 16);
      if (ally.ref.hp <= 0) return;
      drawDropShadow(ctx, ax + 16, ay + 29, 9, 3, palette.c2);
      ctx.drawImage(spriteRenderer._getChar(ally.ref.id, frame, palette, ally.ref.equipment), ax, ay);
    });

    // Framed Game Boy battle log box
    drawGbFrame(ctx, 6, 200, CANVAS_WIDTH - 12, 82, palette);
    ctx.fillStyle = palette.c3;
    ctx.font = 'bold 12px monospace';
    const logs = battle.logs.slice(-2);
    let row = 0;
    for (const line of logs) {
      if (row >= 3) break;
      if (line.length <= 36) {
        ctx.fillText(line, 16, 222 + row * 20);
        row++;
      } else {
        ctx.fillText(line.slice(0, 36), 16, 222 + row * 20);
        row++;
        if (row < 3) {
          ctx.fillText(line.slice(36, 72).trimStart(), 16, 222 + row * 20);
          row++;
        }
      }
    }
  }
}
