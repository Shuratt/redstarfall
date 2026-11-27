/**
 * Cutscene & Ending Montage Renderer (160x144 Game Boy Canvas).
 * Renders letterbox bars, bespoke 4-tone pixel-art scenes, captions, and dialogue.
 * Dependencies: ids.js, pixel_fx.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../data/ids.js';
import { drawDitherRect, drawGbFrame, drawStarSparkle } from './pixel_fx.js';

export class CutsceneRenderer {
  render(ctx, cutsceneState, gameState, mapData, spriteRenderer, puzzleSystem, palette) {
    if (!cutsceneState) return;

    if (cutsceneState.art) {
      this._renderArtScene(ctx, cutsceneState, palette);
    } else {
      spriteRenderer.renderWorld(ctx, gameState, mapData, puzzleSystem, palette);
      // Cinematic letterbox bars
      ctx.fillStyle = palette.c3;
      ctx.fillRect(0, 0, CANVAS_WIDTH, 14);
      ctx.fillRect(0, CANVAS_HEIGHT - 14, CANVAS_WIDTH, 14);
    }

    // Dialogue or Caption Box
    if (cutsceneState.dialogueLines && cutsceneState.dialogueLines.length > 0) {
      this._renderTextBox(ctx, cutsceneState.dialogueLines[0], palette);
    } else if (cutsceneState.caption) {
      this._renderTextBox(ctx, cutsceneState.caption, palette);
    }

    // Subtle skip prompt
    if (cutsceneState.skippable) {
      ctx.fillStyle = palette.c0;
      ctx.font = '6px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('START:SKIP', CANVAS_WIDTH - 4, 9);
      ctx.textAlign = 'left';
    }
  }

  _renderArtScene(ctx, st, palette) {
    const t = st.elapsed;
    if (st.art === 'STARFALL_SKY') {
      drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, palette.c3, palette.c2, 2);
      // Twinkling stars
      drawStarSparkle(ctx, 24, 24, t * 3, palette.c0);
      drawStarSparkle(ctx, 130, 18, t * 3 + 1, palette.c0);
      // Falling Crimson Star
      const prog = Math.min(1, t / 1.8);
      const sx = Math.floor(20 + prog * 100);
      const sy = Math.floor(12 + prog * 68);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(sx - 10, sy - 6, 8, 2);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(sx, sy, 6, 6);
      // Observatory & mountain silhouette
      ctx.fillStyle = palette.c3;
      ctx.fillRect(0, 86, CANVAS_WIDTH, 58);
      ctx.fillRect(108, 66, 28, 22);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(114, 72, 6, 8);
    } else if (st.art === 'STAR_PURIFIED') {
      ctx.fillStyle = palette.c0;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, 48, palette.c1, palette.c0, 2);
      drawStarSparkle(ctx, 80, 44, t * 5, palette.accent);
      drawStarSparkle(ctx, 56, 36, t * 4 + 1, palette.c3);
      drawStarSparkle(ctx, 104, 36, t * 4 + 2, palette.c3);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(0, 88, CANVAS_WIDTH, 56);
    } else if (st.art === 'VILLAGE_PEACE') {
      ctx.fillStyle = palette.c0;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = palette.c1;
      ctx.fillRect(0, 74, CANVAS_WIDTH, 70);
      // Village cottages
      ctx.fillStyle = palette.c3;
      ctx.fillRect(22, 48, 32, 26);
      ctx.fillRect(104, 48, 32, 26);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(26, 54, 24, 18);
      ctx.fillRect(108, 54, 24, 18);
      drawStarSparkle(ctx, 80, 26, t * 3, palette.accent);
    } else if (st.art === 'CREDITS') {
      drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, palette.c3, palette.c2, 2);
      drawGbFrame(ctx, 14, 16, 132, 76, palette);
      ctx.fillStyle = palette.c3;
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RED STARFALL', CANVAS_WIDTH / 2, 34);
      ctx.font = '7px monospace';
      ctx.fillText('A CLASSIC GB FANTASY', CANVAS_WIDTH / 2, 48);
      ctx.fillText('8-BIT WEB AUDIO SYNTH', CANVAS_WIDTH / 2, 62);
      ctx.fillStyle = palette.accent;
      ctx.fillText('★ FIN ★', CANVAS_WIDTH / 2, 78);
      ctx.textAlign = 'left';
    }
  }

  _renderTextBox(ctx, text, palette) {
    drawGbFrame(ctx, 4, 100, CANVAS_WIDTH - 8, 40, palette);
    ctx.fillStyle = palette.c3;
    ctx.font = '7px monospace';
    // Simple 2-line wrap at ~24 chars
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length <= 24) {
        cur = (cur + ' ' + w).trim();
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    lines.slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, 10, 112 + i * 10);
    });
  }
}
