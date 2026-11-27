/**
 * Game Boy Startup Animation for Red Starfall.
 * Renders dithered starfield, falling crimson star trail, framed title drop, and chime.
 * Dependencies: ids.js, pixel_fx.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, EVENT_IDS, SFX_IDS, STATE_IDS } from '../data/ids.js';
import { drawDitherRect, drawGbFrame, drawStarSparkle } from './pixel_fx.js';

export class BootScreen {
  constructor(eventBus, stateMachine) {
    this.eventBus = eventBus;
    this.stateMachine = stateMachine;
    this.timer = 0;
    this.chimePlayed = false;
    this.done = false;
  }

  reset() {
    this.timer = 0;
    this.chimePlayed = false;
    this.done = false;
  }

  update(dt, skipPressed) {
    if (this.done) return;
    if (skipPressed && this.timer > 0.2) {
      this.done = true;
      this.stateMachine.transition(STATE_IDS.TITLE);
      return;
    }

    this.timer += dt;
    if (this.timer >= 1.35 && !this.chimePlayed) {
      this.chimePlayed = true;
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.STAR_CHIME });
    }
    if (this.timer >= 3.0) {
      this.done = true;
      this.stateMachine.transition(STATE_IDS.TITLE);
    }
  }

  render(ctx, palette) {
    ctx.fillStyle = palette.c0;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawDitherRect(ctx, 0, 0, CANVAS_WIDTH, 34, palette.c1, palette.c0, 2);
    drawDitherRect(ctx, 0, CANVAS_HEIGHT - 26, CANVAS_WIDTH, 26, palette.c0, palette.c1, 2);

    const progress = Math.min(1, this.timer / 1.25);
    const titleY = Math.floor(-20 + progress * 86);

    // Falling crimson star with pixel trail
    if (this.timer < 1.45) {
      const starX = Math.floor(138 - progress * 58);
      const starY = Math.floor(-8 + progress * 56);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(starX + 6, starY - 6, 4, 2);
      ctx.fillRect(starX + 10, starY - 10, 3, 2);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(starX, starY, 5, 5);
    } else {
      drawGbFrame(ctx, 18, 42, 124, 52, palette);
      drawStarSparkle(ctx, 80, 52, this.timer * 4, palette.accent);
    }

    ctx.fillStyle = palette.c3;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RED STARFALL', CANVAS_WIDTH / 2, titleY);

    if (this.timer >= 1.45) {
      ctx.fillStyle = palette.c2;
      ctx.font = '7px monospace';
      ctx.fillText('GAME BOY EDITION', CANVAS_WIDTH / 2, 82);
      ctx.fillStyle = palette.c3;
      ctx.fillText('PRESS A / START', CANVAS_WIDTH / 2, 112);
    }
    ctx.textAlign = 'left';
  }
}
