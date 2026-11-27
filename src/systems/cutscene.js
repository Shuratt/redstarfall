/**
 * Step-Based Cutscene Player System.
 * Handles camera pans, dialogue steps, SFX/music cues, flashes, shakes, and skip.
 * Dependencies: ids.js, cutscenes.js.
 */
import { EVENT_IDS, SFX_IDS, STATE_IDS } from '../data/ids.js';
import { CUTSCENES } from '../data/cutscenes.js';

export class CutsceneSystem {
  constructor({ eventBus, stateMachine, spriteRenderer }) {
    this.eventBus = eventBus;
    this.stateMachine = stateMachine;
    this.spriteRenderer = spriteRenderer;
    this.active = null;
  }

  start(cutsceneId, onComplete = null) {
    const def = CUTSCENES[cutsceneId];
    if (!def) {
      if (onComplete) onComplete();
      return;
    }
    this.active = {
      id: cutsceneId,
      skippable: def.skippable !== false,
      steps: [...def.steps],
      stepIndex: 0,
      timer: 0,
      elapsed: 0,
      dialogueLines: null,
      art: null,
      caption: '',
      camStartY: this.spriteRenderer.cameraOffsetY,
      camTargetY: 0,
      camDur: 0,
      onComplete,
    };
    this.stateMachine.transition(STATE_IDS.CUTSCENE);
    this._enterStep();
  }

  skip() {
    if (!this.active || !this.active.skippable) return;
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CANCEL });
    this._finish();
  }

  advance() {
    if (!this.active) return;
    if (this.active.dialogueLines) {
      this.active.dialogueLines.shift();
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CURSOR });
      if (this.active.dialogueLines.length === 0) {
        this.active.dialogueLines = null;
        this._nextStep();
      }
    } else if (this.active.art) {
      // Allow A button to advance scene art early after 0.6s
      if (this.active.elapsed > 0.6) {
        this._nextStep();
      }
    }
  }

  update(dt) {
    if (!this.active) return;
    this.active.elapsed += dt;

    if (this.active.camDur > 0) {
      const t = Math.min(1, this.active.elapsed / this.active.camDur);
      this.spriteRenderer.cameraOffsetY = Math.round(
        this.active.camStartY + (this.active.camTargetY - this.active.camStartY) * t
      );
      if (t >= 1) {
        this.active.camDur = 0;
        this._nextStep();
      }
      return;
    }

    if (this.active.timer > 0) {
      this.active.timer -= dt;
      if (this.active.timer <= 0) {
        this.active.art = null;
        this.active.caption = '';
        this._nextStep();
      }
    }
  }

  _enterStep() {
    if (!this.active) return;
    while (this.active && this.active.stepIndex < this.active.steps.length) {
      const step = this.active.steps[this.active.stepIndex];
      this.active.elapsed = 0;

      if (step.type === 'MUSIC') {
        this.eventBus.emit(EVENT_IDS.PLAY_MUSIC, { musicId: step.musicId });
        this.active.stepIndex++;
        continue;
      }
      if (step.type === 'SFX') {
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: step.sfxId });
        this.active.stepIndex++;
        continue;
      }
      if (step.type === 'FLASH') {
        this.eventBus.emit(EVENT_IDS.VFX_TRIGGER, { type: 'FLASH', color: step.color || '#ffffff' });
        this.active.stepIndex++;
        continue;
      }
      if (step.type === 'SHAKE') {
        this.eventBus.emit(EVENT_IDS.VFX_TRIGGER, { type: 'SHAKE', intensity: step.intensity || 3 });
        this.active.stepIndex++;
        continue;
      }
      if (step.type === 'CAMERA') {
        if (!step.duration || step.duration <= 0) {
          this.spriteRenderer.cameraOffsetY = step.offsetY || 0;
          this.active.stepIndex++;
          continue;
        }
        this.active.camStartY = this.spriteRenderer.cameraOffsetY;
        this.active.camTargetY = step.offsetY || 0;
        this.active.camDur = step.duration;
        return;
      }
      if (step.type === 'WAIT') {
        this.active.timer = step.duration || 0.5;
        return;
      }
      if (step.type === 'SCENE_ART') {
        this.active.art = step.art;
        this.active.caption = step.caption || '';
        this.active.timer = step.duration || 2.5;
        return;
      }
      if (step.type === 'DIALOGUE') {
        this.active.dialogueLines = [...(step.lines || [])];
        return;
      }
      this.active.stepIndex++;
    }

    if (this.active && this.active.stepIndex >= this.active.steps.length) {
      this._finish();
    }
  }

  _nextStep() {
    if (!this.active) return;
    this.active.stepIndex++;
    this._enterStep();
  }

  _finish() {
    const cb = this.active?.onComplete;
    this.active = null;
    this.spriteRenderer.cameraOffsetY = 0;
    if (cb) {
      cb();
    } else {
      this.stateMachine.transition(STATE_IDS.EXPLORE);
    }
  }
}
