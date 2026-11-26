/**
 * Canvas HUD & Battle Scene Renderer (160x144 Game Boy Canvas).
 * Dependencies: ids.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../data/ids.js';

export class HudRenderer {
  renderExploreHud(ctx, gameState, mapData, palette) {
    // Top micro-banner
    ctx.fillStyle = palette.c3;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(0, 0, CANVAS_WIDTH, 11);
    ctx.globalAlpha = 1;

    ctx.fillStyle = palette.c0;
    ctx.font = '7px monospace';
    ctx.fillText(mapData.name.toUpperCase(), 3, 8);
    ctx.textAlign = 'right';
    ctx.fillText(`${gameState.gold}G`, CANVAS_WIDTH - 3, 8);
    ctx.textAlign = 'left';
  }

  renderBattleScene(ctx, battle, spriteRenderer, vfxManager, palette) {
    // Sky / Arena background
    ctx.fillStyle = palette.c0;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = palette.c1;
    ctx.fillRect(0, 62, CANVAS_WIDTH, 82);
    ctx.fillStyle = palette.c3;
    ctx.fillRect(0, 62, CANVAS_WIDTH, 1);

    // Draw enemies across top-center
    const aliveOrAll = battle.enemies;
    const count = aliveOrAll.length;
    const spacing = Math.floor(CANVAS_WIDTH / (count + 1));
    aliveOrAll.forEach((enemy, idx) => {
      const cx = spacing * (idx + 1);
      const cy = 38;
      vfxManager.setTargetPos(enemy.uid, cx, cy);
      if (enemy.hp <= 0) return;
      spriteRenderer.drawBattleEnemy(ctx, enemy, cx, cy, palette);

      // Enemy HP bar
      const barW = 28;
      const bx = (cx - barW / 2) | 0;
      const by = 55;
      ctx.fillStyle = palette.c3;
      ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(bx, by, barW, 3);
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = enemy.isBoss ? palette.accent : palette.c2;
      ctx.fillRect(bx, by, Math.round(barW * ratio), 3);
    });

    // Draw party sprites along lower-left/center
    battle.allies.forEach((ally, idx) => {
      const ax = 22 + idx * 46;
      const ay = 78;
      vfxManager.setTargetPos(ally.uid, ax + 8, ay + 8);
      if (ally.ref.hp <= 0) return;
      spriteRenderer._drawPlayer(ctx, ax, ay, 'UP', palette);
    });

    // Battle log box at bottom of canvas
    ctx.fillStyle = palette.c3;
    ctx.fillRect(2, 102, CANVAS_WIDTH - 4, 40);
    ctx.fillStyle = palette.c0;
    ctx.fillRect(4, 104, CANVAS_WIDTH - 8, 36);

    ctx.fillStyle = palette.c3;
    ctx.font = '7px monospace';
    const logs = battle.logs.slice(-3);
    logs.forEach((line, i) => {
      ctx.fillText(line.slice(0, 25), 7, 114 + i * 10);
    });
  }
}
