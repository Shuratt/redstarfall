/**
 * Visual Effects Manager: Screen shake, flash, floating damage numbers, particles.
 * Inputs: EVENT_IDS.VFX_TRIGGER, dt.
 * Outputs: Canvas offset and overlay rendering.
 * Dependencies: ids.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, EVENT_IDS } from '../data/ids.js';

export class VfxManager {
  constructor(eventBus) {
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.flashTime = 0;
    this.flashColor = '#ffffff';
    this.floats = [];
    this.particles = [];
    this.targetPositions = new Map();

    eventBus.on(EVENT_IDS.VFX_TRIGGER, (ev) => this.trigger(ev));
  }

  setTargetPos(uid, x, y) {
    this.targetPositions.set(uid, { x, y });
  }

  trigger(ev) {
    if (ev.type === 'SHAKE') {
      this.shakeTime = 0.25;
      this.shakeIntensity = ev.intensity || 2;
      return;
    }
    if (ev.type === 'FLASH') {
      this.flashTime = 0.16;
      this.flashColor = ev.color || '#ffffff';
      return;
    }
    const pos = this.targetPositions.get(ev.targetUid) || { x: 80, y: 56 };
    if (ev.value) {
      this.floats.push({
        x: pos.x,
        y: pos.y,
        text: ev.value,
        isHeal: ev.type === 'HEAL',
        isCrit: Boolean(ev.isCrit),
        life: 0.85,
      });
    }
    const count = ev.isCrit ? 10 : 6;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 18 + Math.random() * 24;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        isHeal: ev.type === 'HEAL',
        life: 0.35 + Math.random() * 0.15,
      });
    }
  }

  update(dt) {
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.flashTime > 0) this.flashTime = Math.max(0, this.flashTime - dt);

    for (let i = this.floats.length - 1; i >= 0; i--) {
      this.floats[i].y -= 14 * dt;
      this.floats[i].life -= dt;
      if (this.floats[i].life <= 0) this.floats.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  getShakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    return {
      x: Math.round((Math.random() * 2 - 1) * this.shakeIntensity),
      y: Math.round((Math.random() * 2 - 1) * this.shakeIntensity),
    };
  }

  render(ctx, palette) {
    for (const p of this.particles) {
      ctx.fillStyle = p.isHeal ? palette.c0 : palette.accent;
      ctx.fillRect(p.x | 0, p.y | 0, 2, 2);
    }
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    for (const f of this.floats) {
      ctx.fillStyle = palette.c3;
      ctx.fillText(f.text, (f.x | 0) + 1, (f.y | 0) + 1);
      ctx.fillStyle = f.isHeal ? palette.c0 : f.isCrit ? palette.accent : palette.c1;
      ctx.fillText(f.text, f.x | 0, f.y | 0);
    }
    ctx.textAlign = 'left';

    if (this.flashTime > 0) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.globalAlpha = 1;
    }
  }
}
