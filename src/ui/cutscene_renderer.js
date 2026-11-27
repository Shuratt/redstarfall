/**
 * Cutscene & Ending Montage Renderer (320x288 Game Boy HD Canvas).
 * Renders letterbox bars, bespoke 4-tone pixel-art scenes using 32x32+ assets, captions, and dialogue.
 * Dependencies: ids.js, pixel_fx.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../data/ids.js';
import { drawDitherRect, drawDropShadow, drawGbFrame, drawStarSparkle } from './pixel_fx.js';

export class CutsceneRenderer {
  render(ctx, cutsceneState, gameState, mapData, spriteRenderer, puzzleSystem, palette) {
    if (!cutsceneState) return;

    if (cutsceneState.art) {
      this._renderArtScene(ctx, cutsceneState, spriteRenderer, palette);
    } else {
      spriteRenderer.renderWorld(ctx, gameState, mapData, puzzleSystem, palette);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(0, 0, CANVAS_WIDTH, 24);
      ctx.fillRect(0, CANVAS_HEIGHT - 24, CANVAS_WIDTH, 24);
    }

    if (cutsceneState.dialogueLines && cutsceneState.dialogueLines.length > 0) {
      this._renderTextBox(ctx, cutsceneState.dialogueLines[0], palette);
    } else if (cutsceneState.caption) {
      this._renderTextBox(ctx, cutsceneState.caption, palette);
    }

    if (cutsceneState.skippable) {
      ctx.fillStyle = palette.c0;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('START:SKIP', CANVAS_WIDTH - 8, 16);
      ctx.textAlign = 'left';
    }
  }

  _renderArtScene(ctx, st, spriteRenderer, palette) {
    const t = st.elapsed;
    const frame = Math.floor(t * 2) % 2;

    if (st.art === 'STARFALL_SKY') {
      drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, palette.c3, palette.c2, 2);
      drawStarSparkle(ctx, 48, 48, t * 3, palette.c0);
      drawStarSparkle(ctx, 260, 36, t * 3 + 1, palette.c0);
      const prog = Math.min(1, t / 1.8);
      const sx = Math.floor(40 + prog * 200);
      const sy = Math.floor(24 + prog * 130);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(sx - 20, sy - 10, 16, 4);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx, sy, 10, 10);
      ctx.fillStyle = palette.c3;
      ctx.fillRect(0, 172, CANVAS_WIDTH, 116);
      const tree = spriteRenderer._getTile('TREE', palette);
      for (const tx of [16, 54, 92, 136]) {
        ctx.drawImage(tree, tx, 144);
      }
      ctx.drawImage(spriteRenderer._getEnemy('MALAKOR', palette), 210, 122);
    } else if (st.art === 'STAR_PURIFIED') {
      ctx.fillStyle = palette.c0;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, 96, palette.c1, palette.c0, 2);
      drawStarSparkle(ctx, 160, 88, t * 5, palette.accent);
      drawStarSparkle(ctx, 112, 72, t * 4 + 1, palette.c3);
      drawStarSparkle(ctx, 208, 72, t * 4 + 2, palette.c3);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(0, 176, CANVAS_WIDTH, 112);
      ctx.drawImage(spriteRenderer._getChar('KAEL', frame, palette), 144, 144);
    } else if (st.art === 'VILLAGE_PEACE') {
      ctx.fillStyle = palette.c1;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = palette.c0;
      ctx.fillRect(0, 0, CANVAS_WIDTH, 76);
      spriteRenderer.drawHouse(ctx, 28, 54, palette);
      spriteRenderer.drawTent(ctx, 212, 84, palette);
      ctx.drawImage(spriteRenderer._getTile('PINE', palette), 278, 56);
      drawDropShadow(ctx, 112, 178, 9, 3, palette.c2);
      drawDropShadow(ctx, 160, 178, 9, 3, palette.c2);
      drawDropShadow(ctx, 208, 178, 9, 3, palette.c2);
      ctx.drawImage(spriteRenderer._getChar('KAEL', frame, palette), 96, 150);
      ctx.drawImage(spriteRenderer._getChar('LYRA', frame, palette), 144, 150);
      ctx.drawImage(spriteRenderer._getChar('BRAM', frame, palette), 192, 150);
      drawStarSparkle(ctx, 160, 36, t * 3, palette.accent);
    } else if (st.art === 'CREDITS') {
      drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, palette.c3, palette.c2, 2);
      drawGbFrame(ctx, 28, 32, 264, 152, palette);
      ctx.drawImage(spriteRenderer._getChar('KAEL', frame, palette), 44, 132);
      ctx.drawImage(spriteRenderer._getChar('LYRA', frame, palette), 244, 132);
      ctx.fillStyle = palette.c3;
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RED STARFALL', CANVAS_WIDTH / 2, 68);
      ctx.font = 'bold 12px monospace';
      ctx.fillText('A CLASSIC GB FANTASY', CANVAS_WIDTH / 2, 96);
      ctx.fillText('8-BIT WEB AUDIO SYNTH', CANVAS_WIDTH / 2, 124);
      ctx.fillStyle = palette.accent;
      ctx.fillText('★ FIN ★', CANVAS_WIDTH / 2, 156);
      ctx.textAlign = 'left';
    }
  }

  _renderTextBox(ctx, text, palette) {
    drawGbFrame(ctx, 8, 200, CANVAS_WIDTH - 16, 80, palette);
    ctx.fillStyle = palette.c3;
    ctx.font = 'bold 12px monospace';
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length <= 36) {
        cur = (cur + ' ' + w).trim();
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    lines.slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, 18, 222 + i * 20);
    });
  }
}
