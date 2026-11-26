/**
 * Game Boy Boot Animation for Red Starfall.
 * Drops the pixel title & crimson falling star, plays chime, then enters TITLE.
 * Dependencies: ids.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, EVENT_IDS, SFX_IDS, STATE_IDS } from '../data/ids.js';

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
    if (this.timer >= 2.7) {
      this.done = true;
      this.stateMachine.transition(STATE_IDS.TITLE);
    }
  }

  render(ctx, palette) {
    ctx.fillStyle = palette.c0;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Dropping logo
    const progress = Math.min(1, this.timer / 1.25);
    const titleY = Math.floor(-16 + progress * 82);

    // Crimson falling star trail
    if (this.timer < 1.5) {
      const starX = Math.floor(130 - progress * 50);
      const starY = Math.floor(-10 + progress * 64);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(starX, starY, 4, 4);
      ctx.fillStyle = palette.c2;
      ctx.fillRect(starX + 4, starY - 4, 3, 2);
      ctx.fillRect(starX + 7, starY - 7, 2, 2);
    } else {
      // Resting star icon above title
      ctx.fillStyle = palette.accent;
      ctx.fillRect(78, 48, 4, 4);
      ctx.fillRect(79, 46, 2, 8);
      ctx.fillRect(76, 49, 8, 2);
    }

    ctx.fillStyle = palette.c3;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RED STARFALL', CANVAS_WIDTH / 2, titleY);

    if (this.timer >= 1.45) {
      ctx.fillStyle = palette.c2;
      ctx.font = '7px monospace';
      ctx.fillText('GAME BOY EDITION', CANVAS_WIDTH / 2, 84);
    }
    ctx.textAlign = 'left';
  }
}
