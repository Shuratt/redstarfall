/**
 * Dynamic Atmosphere Manager: Wind Particles, Day/Night Cycle, Fireflies, and Pixel Light Halos.
 * Dependencies: ids.js.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, MAP_IDS } from '../data/ids.js';

const PHASES = [
  { name: 'DAWN', t: 0.05 },
  { name: 'DAY', t: 0.28 },
  { name: 'DUSK', t: 0.60 },
  { name: 'NIGHT', t: 0.82 },
];

export class AtmosphereManager {
  constructor() {
    this.timeOfDay = 0.28; // Starts in bright DAY
    this.cycleDuration = 90; // seconds per full day-night cycle
    this.windTime = 0;
    this.particles = [];
    for (let i = 0; i < 20; i++) {
      this.particles.push(this._spawnParticle(true));
    }
  }

  _spawnParticle(randomX = false) {
    return {
      x: randomX ? Math.random() * CANVAS_WIDTH : -6,
      y: Math.random() * CANVAS_HEIGHT,
      vx: 14 + Math.random() * 14,
      vy: 4 + Math.random() * 8,
      phase: Math.random() * Math.PI * 2,
      size: Math.random() < 0.35 ? 2 : 1,
    };
  }

  getPhaseName() {
    const t = this.timeOfDay;
    if (t < 0.12 || t >= 0.92) return 'DAWN';
    if (t < 0.52) return 'DAY';
    if (t < 0.68) return 'DUSK';
    return 'NIGHT';
  }

  setPhase(name) {
    const found = PHASES.find((p) => p.name === name);
    if (found) this.timeOfDay = found.t;
  }

  cycleTimePhase() {
    const cur = this.getPhaseName();
    const idx = PHASES.findIndex((p) => p.name === cur);
    const next = PHASES[(idx + 1) % PHASES.length];
    this.timeOfDay = next.t;
    return next.name;
  }

  getShadowParams() {
    const phase = this.getPhaseName();
    if (phase === 'DAWN') return { dx: 4, len: 4 };
    if (phase === 'DAY') return { dx: 1, len: 3 };
    if (phase === 'DUSK') return { dx: -4, len: 4 };
    return { dx: 0, len: 3 };
  }

  update(dt) {
    this.windTime += dt;
    this.timeOfDay = (this.timeOfDay + dt / this.cycleDuration) % 1;

    for (const p of this.particles) {
      p.phase += dt * 3;
      p.x += (p.vx + Math.sin(p.phase) * 5) * dt;
      p.y += (p.vy + Math.cos(p.phase * 0.8) * 3) * dt;
      if (p.x > CANVAS_WIDTH + 6 || p.y > CANVAS_HEIGHT + 6) {
        Object.assign(p, this._spawnParticle(false));
      }
    }
  }

  renderParticles(ctx, mapId, palette) {
    const isDungeon =
      mapId === MAP_IDS.SUNKEN_OBSERVATORY_1F || mapId === MAP_IDS.SUNKEN_OBSERVATORY_2F;
    const phase = this.getPhaseName();

    for (const p of this.particles) {
      if (isDungeon) {
        ctx.fillStyle = Math.sin(p.phase) > 0 ? palette.c0 : palette.accent;
        ctx.fillRect(p.x | 0, p.y | 0, p.size, p.size);
      } else if (phase === 'NIGHT') {
        if (Math.sin(p.phase * 1.5) > -0.25) {
          ctx.fillStyle = palette.c0;
          ctx.fillRect(p.x | 0, p.y | 0, 2, 2);
        }
      } else {
        ctx.fillStyle = p.size === 2 ? palette.c0 : palette.c2;
        ctx.fillRect(p.x | 0, p.y | 0, p.size + 1, 1);
      }
    }
  }

  renderLighting(ctx, isDungeon, lightSources, palette) {
    const phase = this.getPhaseName();

    if (isDungeon) {
      ctx.fillStyle = palette.c3;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.globalAlpha = 1;
    } else if (phase === 'DUSK' || phase === 'DAWN') {
      ctx.fillStyle = palette.c2;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.globalAlpha = 1;
    } else if (phase === 'NIGHT') {
      ctx.fillStyle = palette.c3;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.globalAlpha = 1;
    }

    if (isDungeon || phase === 'NIGHT' || phase === 'DUSK') {
      for (const ls of lightSources) {
        const flicker = Math.floor(Math.sin(this.windTime * 7 + ls.x) * 2);
        const r = (ls.radius || 32) + flicker;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = palette.c0;
        ctx.globalAlpha = 0.15;
        ctx.beginPath();
        ctx.arc(ls.x | 0, ls.y | 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(ls.x | 0, ls.y | 0, Math.floor(r * 0.55), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}
