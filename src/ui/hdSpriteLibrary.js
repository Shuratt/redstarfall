/**
 * High-Detail 4-Tone Pixel-Art Asset Library — v3 (Pokémon GBC quality reference).
 * All sprites drawn pixel-by-pixel using PixelCanvas layered drawing with:
 *   - Proper anatomy (torso, limbs, head, feet) for characters
 *   - Dithering for depth/shadow transitions
 *   - Distinct silhouettes for all enemy types
 *   - Rich tile detail (stone grout, moss, pebbles, grass blades, bark)
 *   - 4-frame walk animation support for characters
 *   - Equipment overlays (weapon, armor, accessory) altering body render
 * Dependencies: pixelArtBuilder.js
 */
import { PixelCanvas } from './pixelArtBuilder.js';

// ─────────────────────────────────────────────────────────────────────────────
// TILE BUILDERS
// ─────────────────────────────────────────────────────────────────────────────

export function buildHdTile(kind, palette) {
  const p = new PixelCanvas(32, 32, palette);

  // ── GRASS A ── lush meadow: varied blade clusters, pebbles, tiny flower
  if (kind === 'GRASS_A') {
    p.rect(0, 0, 32, 32, 1);
    // Fine-grained grass blades scattered across
    const blades = [
      [2,4],[7,2],[14,5],[20,3],[26,2],[29,5],[4,10],[11,9],[18,8],[24,10],[30,8],
      [1,16],[6,18],[13,15],[19,17],[27,16],[3,24],[9,22],[16,24],[23,22],[30,24],
      [5,28],[12,27],[20,29],[28,26],
    ];
    for (const [bx, by] of blades) {
      p.px(bx,     by,   2);
      p.px(bx+1,   by-1, 2);
      p.px(bx,     by+1, 1);
    }
    // Scattered pebbles (1px c2 dot)
    for (const [rx, ry] of [[10,20],[22,14],[16,30],[28,20]]) p.px(rx,ry,2);
    // Single dandelion-style dot cluster (c0 highlight)
    p.px(15,12,0); p.px(14,13,0); p.px(16,13,0); p.px(15,14,1);
    return p.canvas;
  }

  // ── GRASS B ── slightly worn variant: fewer blades, more c0 speckles
  if (kind === 'GRASS_B') {
    p.rect(0, 0, 32, 32, 1);
    const blades = [
      [4,6],[10,4],[17,6],[24,4],[30,7],[2,13],[8,14],[15,12],[22,14],[29,12],
      [0,20],[7,21],[14,19],[21,21],[28,19],[5,27],[13,26],[20,28],[27,26],
    ];
    for (const [bx, by] of blades) {
      p.px(bx,by,2); p.px(bx+1,by-1,2); p.px(bx,by+1,1);
    }
    // Worn/bare patches: c0 light speckle
    for (const [sx,sy] of [[9,9],[22,22],[16,16],[3,27]]) p.px(sx,sy,0);
    // Tiny flower
    p.px(26,10,0); p.px(25,11,0); p.px(27,11,0); p.px(26,12,1);
    return p.canvas;
  }

  // ── PATH ── cobblestone: 4 stones with grout, moss corners, worn edges
  if (kind === 'PATH') {
    p.rect(0, 0, 32, 32, 2); // grout base
    const stones = [
      { x:1,  y:1,  w:14, h:13 },
      { x:17, y:1,  w:14, h:13 },
      { x:2,  y:16, w:12, h:14 },
      { x:16, y:16, w:14, h:14 },
    ];
    for (const s of stones) {
      p.rect(s.x+1, s.y, s.w-2, s.h, 0);
      p.rect(s.x, s.y+1, s.w, s.h-2, 0);
      // Inner c1 highlight band (top/left)
      p.rect(s.x+1, s.y+1, s.w-4, 2, 1);
      p.rect(s.x+1, s.y+1, 2, s.h-4, 1);
      // Bottom-right bevel shadow
      p.rect(s.x+1,       s.y+s.h-1, s.w-2, 1, 2);
      p.rect(s.x+s.w-1,  s.y+1,     1, s.h-2, 2);
      // Moss speckles on corner
      p.px(s.x+2, s.y+s.h-3, 2);
      p.px(s.x+s.w-3, s.y+2, 2);
    }
    // Extra grout crack lines
    p.rect(0,15,32,2,2); p.rect(15,0,2,32,2);
    return p.canvas;
  }

  // ── TREE ── round broad-leaf tree with bark texture + layered canopy
  if (kind === 'TREE') {
    // Trunk with bark lines
    p.rect(13, 20, 6, 11, 2);
    p.rect(14, 20, 2, 10, 1);  // bark highlight strip
    p.px(15, 23, 0); p.px(15, 27, 0);  // bark knots
    // Ground shadow ellipse
    p.ellipse(16, 31, 8, 2, 2);
    // Canopy — 3 overlapping blob clusters
    p.ellipse(16, 12, 11, 9, 2);   // main mass
    p.ellipse(10, 14, 7, 6, 1);    // left highlight lobe
    p.ellipse(22, 15, 6, 5, 2);    // right dark lobe
    p.ellipse(16, 7,  7, 5, 1);    // top lobe
    p.ellipse(13, 5,  4, 3, 0);    // top-left rim highlight
    p.px(21,8,0); p.px(22,9,0);   // rim highlight dots right
    // Leaf crevice darks
    p.px(16,15,3); p.px(14,16,3); p.px(18,16,3);
    p.px(10,18,3); p.px(21,18,3);
    // Dither transition edge bottom-canopy
    p.ditherRect(10,16,12,4, 2,3, 2);
    p.outlineAuto();
    return p.canvas;
  }

  // ── PINE ── tall conifer, tiered layers
  if (kind === 'PINE') {
    p.rect(14, 24, 4, 7, 2);
    p.rect(15, 24, 1, 6, 1);
    p.ellipse(16, 30, 5, 2, 2);
    const tiers = [
      { cx:16, cy:21, rx:10, ry:5 },
      { cx:16, cy:16, rx:8,  ry:4 },
      { cx:16, cy:11, rx:6,  ry:4 },
      { cx:16, cy:7,  rx:4,  ry:3 },
      { cx:16, cy:3,  rx:2,  ry:2 },
    ];
    for (const t of tiers) {
      p.ellipse(t.cx, t.cy, t.rx, t.ry, 2);
      p.ellipse(t.cx-2, t.cy-1, Math.max(1,t.rx-3), Math.max(1,t.ry-1), 1);
      p.px(t.cx-t.rx+2, t.cy-1, 0);
    }
    p.outlineAuto();
    return p.canvas;
  }

  // ── BOULDER ── round mossy rock
  if (kind === 'BOULDER') {
    p.ellipse(16, 24, 11, 3, 2); // shadow
    p.ellipse(16, 17, 11, 9, 2);
    p.ellipse(13, 14, 7, 6, 1);  // lit upper face
    p.ellipse(11, 11, 4, 3, 0);  // bright rim
    p.ditherRect(14,18,8,5,2,3,2); // dark base dither
    p.px(20,19,3); p.px(21,20,3);  // deep crevice
    // Moss dots
    p.px(9,16,2); p.px(10,18,2); p.px(22,17,3);
    p.outlineAuto();
    return p.canvas;
  }

  // ── FENCE_H ── horizontal picket fence
  if (kind === 'FENCE_H') {
    p.rect(3,9,26,4,1); p.rect(3,9,26,1,0); p.rect(3,12,26,1,2);
    p.rect(3,18,26,4,1); p.rect(3,18,26,1,0); p.rect(3,21,26,1,2);
    for (const px of [4, 15, 26]) {
      p.rect(px,4,4,22,2); p.rect(px+1,4,2,21,1); p.rect(px+1,4,2,3,0);
    }
    p.outlineAuto();
    return p.canvas;
  }

  // ── FENCE_V ── vertical post fence
  if (kind === 'FENCE_V') {
    p.rect(14,2,4,28,2); p.rect(15,2,2,28,1);
    p.rect(10,5,12,5,1); p.rect(11,5,10,2,0);
    p.rect(10,19,12,5,1); p.rect(11,19,10,2,0);
    p.outlineAuto();
    return p.canvas;
  }

  // ── BENCH ── wooden park bench with slats
  if (kind === 'BENCH') {
    // Seat slats
    p.rect(3,13,26,2,0); p.rect(3,16,26,2,1); p.rect(3,19,26,2,2);
    // Seat frame
    p.rect(3,13,26,8,2); p.rect(4,14,24,1,0); p.rect(4,15,24,1,1);
    // Back rest
    p.rect(3,8,26,4,2); p.rect(4,9,24,1,1); p.rect(4,8,24,1,0);
    // Legs
    p.rect(5,21,3,8,2); p.rect(6,22,1,6,1);
    p.rect(24,21,3,8,2); p.rect(25,22,1,6,1);
    p.outlineAuto();
    return p.canvas;
  }

  // ── DUNGEON_WALL ── stone block wall with water stains and moss
  if (kind === 'DUNGEON_WALL') {
    p.rect(0,0,32,32,3);
    const bricks = [
      {x:1,y:1,w:14,h:9},{x:17,y:1,w:14,h:9},
      {x:1,y:12,w:7,h:9},{x:10,y:12,w:12,h:9},{x:24,y:12,w:7,h:9},
      {x:1,y:23,w:14,h:8},{x:17,y:23,w:14,h:8},
    ];
    for (const b of bricks) {
      p.rect(b.x,b.y,b.w,b.h,2);
      p.rect(b.x,b.y,b.w,2,1);
      p.rect(b.x+1,b.y+1,b.w-3,1,0); // top rim highlight
      // Water stain streak
      p.px(b.x+b.w-3, b.y+3, 3);
      p.px(b.x+b.w-3, b.y+4, 3);
      p.px(b.x+b.w-3, b.y+5, 2);
    }
    // Moss patch lower-left
    p.px(2,27,2); p.px(3,28,2); p.px(2,29,1); p.px(4,29,2);
    return p.canvas;
  }

  // ── DUNGEON_FLOOR ── worn flagstone
  if (kind === 'DUNGEON_FLOOR') {
    p.rect(0,0,32,32,1);
    // Flagstone cross dividers
    p.rect(0,15,32,2,2); p.rect(15,0,2,32,2);
    // Per-slab inner shadow
    for (const [gx,gy] of [[1,1],[17,1],[1,17],[17,17]]) {
      p.rect(gx,gy+12,12,2,2);
    }
    // Worn marks / debris
    for (const [dx,dy] of [[5,5],[22,8],[8,22],[24,25],[14,14]]) {
      p.px(dx,dy,0); p.px(dx+1,dy,0);
    }
    return p.canvas;
  }

  // ── STAIRS ──
  if (kind === 'STAIRS') {
    p.rect(0,0,32,32,3);
    for (let i = 0; i < 6; i++) {
      const y = 2 + i*5;
      const col = i < 2 ? 0 : i < 4 ? 1 : 2;
      p.rect(2+i*2, y, 28-i*4, 4, col);
      p.rect(2+i*2, y, 28-i*4, 1, 0);
      p.rect(2+i*2, y+3, 28-i*4, 1, 3);
    }
    return p.canvas;
  }

  // ── DOOR ──
  if (kind === 'DOOR') {
    p.rect(0,0,32,32,3);
    p.rect(2,2,28,28,2);
    // Door panels (2×2 grid)
    p.rect(4,4,10,10,1); p.rect(4,5,10,8,0); p.px(4,4,1);
    p.rect(18,4,10,10,1); p.rect(18,5,10,8,0); p.px(18,4,1);
    p.rect(4,18,10,10,1); p.rect(4,19,10,8,0);
    p.rect(18,18,10,10,1); p.rect(18,19,10,8,0);
    // Centre rail
    p.rect(2,14,28,4,3);
    // Doorknob
    p.rect(21,14,5,7,'A'); p.px(23,16,0); p.px(23,17,0);
    return p.canvas;
  }

  // ── CRACKED_WALL ──
  if (kind === 'CRACKED_WALL') {
    const base = buildHdTile('DUNGEON_WALL', palette);
    const c = base.getContext('2d');
    c.fillStyle = palette.c3;
    for (let i = 0; i < 22; i++) {
      c.fillRect(14 + Math.round(Math.sin(i * 0.6) * 3), 4 + i, 2, 2);
    }
    c.fillStyle = palette.c2;
    for (const [fx,fy] of [[10,10],[12,16],[18,8],[16,20]]) c.fillRect(fx,fy,1,1);
    return base;
  }

  // ── CHEST_CLOSED / CHEST_OPEN ──
  if (kind === 'CHEST_CLOSED' || kind === 'CHEST_OPEN') {
    const open = kind === 'CHEST_OPEN';
    // Body
    p.rect(5,10,22,15,2);
    // Lid
    p.rect(5,open?4:8,22,open?5:4,2);
    p.rect(6,open?5:9,20,open?3:2,1);
    p.rect(7,open?6:10,18,1,0);
    // Lock plate
    p.rect(13,13,6,5, open?3:'A');
    p.px(16,15, open?2:0);
    // Rim band
    p.rect(5,15,22,2,3);
    // Loot glow if open
    if (open) { p.rect(7,16,18,5,1); p.px(16,17,0); }
    p.outlineAuto();
    return p.canvas;
  }

  // ── BLOCK ── pushable stone
  if (kind === 'BLOCK') {
    p.rect(2,2,28,28,2);
    p.rect(3,3,26,24,1);
    p.rect(4,4,24,3,0);
    p.rect(8,8,16,16,2);
    p.rect(11,11,10,10,0);
    p.rect(14,14,4,4,3);
    p.outlineAuto();
    return p.canvas;
  }

  return p.canvas;
}

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER BUILDER — 4-frame walk, equipment overlays
// frame 0 = stand, 1 = step-left, 2 = stand-alt, 3 = step-right
// ─────────────────────────────────────────────────────────────────────────────

export function buildHdCharacter(charId, frame, palette, equipment = {}) {
  const p = new PixelCanvas(32, 32, palette);
  const f4 = frame % 4;              // 0=stand,1=walk-L,2=stand,3=walk-R
  const bob = (f4 === 0 || f4 === 2) ? 0 : 1;
  const lLeg = f4 === 1 ? -2 : f4 === 3 ? 2 : 0;  // left-leg y-offset
  const rLeg = f4 === 1 ? 2 : f4 === 3 ? -2 : 0;  // right-leg y-offset

  const weapon = equipment.weapon || '';
  const armor  = equipment.armor  || '';
  const acc    = equipment.accessory || '';

  // ── CAPE / CLOAK behind body ──
  if (acc === 'GUARDIAN_CREST' || acc === 'STARLIGHT_SIGIL') {
    const sway = (f4 % 2 === 0) ? 0 : 1;
    const capeColor = acc === 'STARLIGHT_SIGIL' ? 'A' : 2;
    p.rect(6-sway, 14+bob, 5, 13, capeColor);
    p.rect(7-sway, 15+bob, 3, 11, 1);
  }
  if (acc === 'SECRET_RING') {
    // Small glow ring on hand
    p.px(23, 19+bob, 'A'); p.px(22, 20+bob, 'A');
  }

  // ── BOOTS ── (left and right, animated offset)
  const bootColor = armor === 'IRON_PLATE' ? 2 : (armor === 'ASTRAL_MAIL' ? 1 : 2);
  // Left boot
  p.rect(10, 24+lLeg, 5, 7, bootColor);
  p.rect(10, 24+lLeg, 5, 1, 0);       // boot cuff highlight
  p.rect(10, 29+lLeg, 5, 2, 3);       // boot sole
  // Right boot
  p.rect(17, 24+rLeg, 5, 7, bootColor);
  p.rect(17, 24+rLeg, 5, 1, 0);
  p.rect(17, 29+rLeg, 5, 2, 3);

  // ── LEGS / PANTS ──
  const pantsColor = armor === 'STARWEAVE_ROBE' ? 2 : 2;
  p.rect(10, 20+bob, 5, 5, pantsColor);
  p.rect(17, 20+bob, 5, 5, pantsColor);
  p.rect(14, 20+bob, 4, 4, 1); // inner lighter gap

  // ── BODY / TORSO ──
  const isRobe   = armor === 'STARWEAVE_ROBE' || charId === 'LYRA';
  const isHeavy  = armor === 'IRON_PLATE' || armor === 'ASTRAL_MAIL';

  if (isRobe) {
    // Wide flowing robe
    p.rect(8, 13+bob, 16, 10, 2);
    p.rect(10,14+bob, 12, 8, 1);
    p.rect(13,15+bob,  6, 6, 0);  // bright front panel
    p.rect(13,20+bob,  6, 2, 2);  // robe hem shadow
  } else {
    // Tunic / armour
    p.rect(9, 13+bob, 14, 9, isHeavy ? 2 : 1);
    p.rect(11,14+bob, 10, 6, isHeavy ? 1 : 0);
    // Belt
    p.rect(9, 21+bob, 14, 2, 3);
    p.px(15, 21+bob, 0); p.px(16, 21+bob, 0); // buckle
  }
  // Pauldrons for heavy armour
  if (isHeavy) {
    const pc = armor === 'ASTRAL_MAIL' ? 0 : 1;
    p.rect(6, 12+bob, 5, 5, 2); p.rect(7,12+bob,3,3,pc); // left
    p.rect(21,12+bob, 5, 5, 2); p.rect(22,12+bob,3,3,pc); // right
  }
  // Star sigil on chest
  if (armor === 'ASTRAL_MAIL' || charId === 'KAEL') {
    p.px(14,16+bob,'A'); p.px(16,16+bob,'A'); p.px(15,15+bob,'A'); p.px(15,17+bob,'A');
  }
  // Scholar collar
  if (acc === 'SCHOLAR_CHARM') {
    p.rect(10,13+bob,12,2,0);
  }

  // ── ARMS ──
  // Left arm
  p.rect(6,  14+bob, 4, 7, isHeavy ? 2 : 1);
  p.rect(7,  15+bob, 2, 5, 0);
  // Right arm (weapon side — often hidden by weapon)
  p.rect(22, 14+bob, 4, 7, isHeavy ? 2 : 1);
  p.rect(23, 15+bob, 2, 5, 0);

  // ── WEAPON ──
  if (weapon === 'STARSTEEL_BLADE') {
    p.rect(26,  5+bob, 2, 18, 0);   // blade
    p.rect(27,  7+bob, 1, 14, 1);   // blade edge highlight
    p.rect(23, 20+bob, 8,  2,'A');  // crimson crossguard
    p.rect(26, 22+bob, 2,  3, 2);   // grip
  } else if (weapon === 'ASTRAL_ROD') {
    p.rect(26,  7+bob, 2, 20, 2);
    p.ellipse(27, 5+bob, 3, 3, 'A');
    p.px(27, 5+bob, 0);
  } else if (weapon === 'ASHEN_STAFF' || (charId === 'LYRA' && !weapon)) {
    p.rect(26,  8+bob, 2, 20, 2);
    p.rect(25,  6+bob, 4,  4,'A');
    p.px(26,  7+bob, 0);
    p.px(26, 24+bob, 2); // staff tip ferrule
  } else if (weapon === 'TITAN_HAMMER') {
    p.rect(26, 10+bob, 2, 17, 2);  // haft
    p.rect(22,  5+bob,10,  7, 1);  // hammerhead
    p.rect(23,  6+bob, 8,  3, 0);  // face highlight
    p.rect(22, 11+bob,10,  1, 3);  // shadow underside
  } else if (weapon === 'RUNIC_AXE' || (charId === 'BRAM' && !weapon)) {
    p.rect(26, 10+bob, 2, 16, 2);  // haft
    p.rect(22,  6+bob, 8,  7, 1);  // axe head
    p.rect(23,  7+bob, 5,  5, 0);  // blade face
    p.rect(28,  6+bob, 3,  5, 2);  // back spike
  } else {
    // Default iron sword
    p.rect(25, 12+bob, 2, 13, 0);
    p.rect(24, 23+bob, 4,  2, 2);
    p.px(25, 11+bob, 1); // pommel
  }

  // ── HEAD & NECK ──
  // Neck
  p.rect(14, 10+bob, 4, 4, 0);
  // Head: round oval
  p.ellipse(16, 7+bob, 6, 5, 0);
  // Face: eyes
  p.rect(13,  7+bob, 2, 2, 3); // left eye
  p.rect(18,  7+bob, 2, 2, 3); // right eye
  p.px(14, 8+bob, 'A');        // left pupil highlight
  p.px(19, 8+bob, 'A');        // right pupil highlight
  // Mouth / chin
  p.px(15, 10+bob, 2); p.px(16, 10+bob, 2);

  // ── HAIR / HELM ──
  if (charId === 'KAEL') {
    // Spiky dark hair with red highlight band
    p.rect(10, 1+bob, 12, 5, 2);
    p.px(10, 1+bob, 3); p.px(13, 0+bob, 2); p.px(16, 0+bob, 2); p.px(19, 1+bob, 2);
    p.rect(10, 5+bob, 12, 2,'A'); // Red headband stripe
    // Sideburns
    p.rect(9,  5+bob, 2, 3, 2);
    p.rect(21, 5+bob, 2, 3, 2);
  } else if (charId === 'LYRA') {
    // Long side-swept dark hair
    p.rect(9,  2+bob, 14, 4, 2);
    p.rect(8,  4+bob,  2, 5, 2); // left drape
    p.rect(22, 4+bob,  2, 5, 2); // right drape
    p.px(9,  2+bob, 3); p.px(10, 1+bob, 2);
    // Hair ornament
    p.px(21, 2+bob, 'A');
  } else if (charId === 'BRAM') {
    // Iron helm with horn stubs
    p.rect(9, 2+bob, 14, 6, 2);  // helm
    p.rect(10,3+bob, 12, 3, 1);  // face visor highlight
    p.rect(8, 2+bob,  2, 4, 0);  // left horn
    p.rect(22,2+bob,  2, 4, 0);  // right horn
    // Chain coif under
    p.rect(9,  8+bob,  2, 4, 2);
    p.rect(21, 8+bob,  2, 4, 2);
    // Beard
    p.rect(11, 11+bob, 10, 3, 2);
    p.rect(13, 12+bob,  6, 2, 1);
  } else {
    // Generic NPC: simple short hair
    p.rect(10, 2+bob, 12, 4, 2);
    p.rect(9,  5+bob,  2, 3, 2);
    p.rect(21, 5+bob,  2, 3, 2);
  }

  // Orbiting halo for STARLIGHT_SIGIL
  if (acc === 'STARLIGHT_SIGIL') {
    const oy = (f4 % 2 === 0) ? 1 : 2;
    p.px(5, oy,'A'); p.px(4, oy+1, 0); p.px(6, oy+1, 0); p.px(5, oy+2,'A');
  }

  p.outlineAuto();
  return p.canvas;
}

// ─────────────────────────────────────────────────────────────────────────────
// ENEMY BUILDER — detailed anatomy for each monster type
// ─────────────────────────────────────────────────────────────────────────────

export function buildHdEnemy(spriteKey, palette, animFrame = 0) {
  const af = animFrame % 2; // breathing / float offset

  // ══ BOSS: MALAKOR (72×60) ══
  if (spriteKey === 'MALAKOR') {
    const p = new PixelCanvas(72, 60, palette);
    // Tattered astral wings with layered feathers
    // Left wing
    p.ellipse(13, 28, 13, 11, 2);
    p.ellipse(10, 24, 9,  7, 1);
    p.ditherRect(4, 20, 14, 10, 1, 2, 2);
    for (let fy = 18; fy < 36; fy += 4) {
      p.rect(4, fy, 3+Math.floor((fy-18)/3), 2, 1);
      p.px(3+Math.floor((fy-18)/3), fy, 0);
    }
    // Right wing (mirror)
    p.ellipse(59, 28, 13, 11, 2);
    p.ellipse(62, 24,  9,  7, 1);
    p.ditherRect(54, 20, 14, 10, 1, 2, 2);
    for (let fy = 18; fy < 36; fy += 4) {
      const fw = 3+Math.floor((fy-18)/3);
      p.rect(68-fw, fy, fw, 2, 1);
      p.px(69-fw, fy, 0);
    }

    // Swirling astral cloak
    p.ellipse(36, 36+af, 15, 18, 2);
    p.ditherRect(24, 26, 24, 22, 2, 3, 2);
    p.rect(28, 44, 16, 12, 2); // cloak bottom
    p.ditherRect(29,45,14,10,2,3,3);

    // Armour pauldrons
    p.ellipse(22, 24-af, 7, 5, 1); p.rect(18, 20-af, 7, 2, 0);
    p.ellipse(50, 24-af, 7, 5, 1); p.rect(47, 20-af, 7, 2, 0);

    // Horns
    p.rect(25, 2, 5, 12, 0); p.rect(26, 3, 3, 10, 2); // left horn
    p.rect(42, 2, 5, 12, 0); p.rect(43, 3, 3, 10, 2); // right horn

    // Head / Skull visage
    p.ellipse(36, 16-af, 10, 9, 2);
    p.ellipse(36, 15-af,  8, 7, 1); // inner lighter face
    // Eye sockets (empty dark pits)
    p.rect(29, 13-af, 5, 4, 3); p.rect(31,14-af,3,2,0);
    p.rect(38, 13-af, 5, 4, 3); p.rect(39,14-af,3,2,0);
    // Glowing pupils
    p.px(32, 15-af, 'A'); p.px(40, 15-af, 'A');
    // Jaw / teeth
    p.rect(31, 20-af, 10, 3, 2);
    for (let tx = 32; tx <= 39; tx += 3) p.rect(tx, 21-af, 2, 3, 0);

    // Crimson Star Core chest crystal
    p.ellipse(36, 32+af, 7, 7, 'A');
    p.ellipse(36, 32+af, 4, 4, 0);
    p.px(35, 31+af, 1); p.px(37, 31+af, 1);

    // Dark gauntlet hands
    p.ellipse(16, 38, 5, 4, 2); p.rect(12, 36, 4, 5, 2);
    p.ellipse(56, 38, 5, 4, 2); p.rect(56, 36, 4, 5, 2);

    p.outlineAuto();
    return p.canvas;
  }

  // ══ BOSS: AUTOMATON (64×56) ══
  if (spriteKey === 'AUTOMATON') {
    const p = new PixelCanvas(64, 56, palette);
    // Heavy mechanical legs with pistons
    p.rect(16, 38, 10, 14, 2); p.rect(17,39,8,12,1); p.rect(18,40,2,10,0); // left
    p.rect(38, 38, 10, 14, 2); p.rect(39,39,8,12,1); p.rect(39,40,2,10,0); // right
    p.rect(14,48,12,4,3); p.rect(38,48,12,4,3); // feet

    // Barrel torso
    p.rect(13,14,38,26,2);
    p.ditherRect(17,18,30,18,1,2,2);
    // Rivet detail rows
    for (let ry = 16; ry <= 36; ry += 5) {
      for (let rx = 16; rx <= 46; rx += 7) p.px(rx,ry,0);
    }
    // Pauldrons
    p.ellipse(11,22,8,7,1); p.rect(5,26,8,10,2); p.rect(6,27,6,8,1); // left
    p.ellipse(53,22,8,7,1); p.rect(51,26,8,10,2); p.rect(52,27,6,8,1); // right
    // Fists
    p.rect(4,34,8,10,2); p.rect(5,35,6,8,1); p.px(5,38,0);
    p.rect(52,34,8,10,2); p.rect(53,35,6,8,1); p.px(53,38,0);

    // Head (box helm)
    p.rect(20,4,24,12,1);
    p.rect(21,5,22,10,0);  // dark visor area
    // Eye slits (glowing red)
    p.rect(23,8,6,3,'A'); p.rect(35,8,6,3,'A');
    p.rect(24,9,4,1,0); p.rect(36,9,4,1,0); // pupil dark
    // Antenna
    p.rect(31,1,2,5,2); p.px(31,0,'A'); p.px(32,0,'A');

    // Crimson reactor core
    p.ellipse(32,27+af,7,7,'A'); p.ellipse(32,27+af,4,4,0);
    p.px(31,26+af,1); p.px(33,26+af,1);

    p.outlineAuto();
    return p.canvas;
  }

  // ══ STANDARD MONSTERS (48×44) ══
  const p = new PixelCanvas(48, 44, palette);

  if (spriteKey === 'SLIME') {
    // Ground shadow
    p.ellipse(24, 42, 14, 2, 2);
    // Body — amorphous blob with dithered mid-section
    p.ellipse(24, 26, 16, 12, 2);
    p.ellipse(22, 23, 12,  9, 1);
    p.ellipse(18, 19,  5,  4, 0); // bright top-left sheen
    p.ditherRect(16, 28, 16, 8, 2, 3, 2);  // bottom-dark dither
    // Bubbles / texture
    p.ellipse(28, 20,  3,  2, 0);
    p.px(29,19,1);
    // Eyes (cartoonish oval eyes with slit pupils)
    p.rect(16, 21, 5, 5, 3); p.rect(17,22,3,3,0);  // left socket
    p.rect(27, 21, 5, 5, 3); p.rect(28,22,3,3,0);  // right socket
    p.px(18, 23, 1); p.px(29, 23, 1);               // pupil glint
    // Mouth: wavy drool
    p.rect(19, 30, 10, 2, 3);
    p.px(20,31,0); p.px(22,31,2); p.px(24,31,0); p.px(26,31,2);
    // Pseudo-limb nubs (crawling motion feel)
    p.rect(10,32,5,4,2); p.rect(11,33,3,2,1);
    p.rect(33,32,5,4,2); p.rect(34,33,3,2,1);
    p.outlineAuto();
  }

  else if (spriteKey === 'WOLF') {
    // Shadow
    p.ellipse(26, 42, 12, 2, 2);
    // Hindquarters & tail
    p.ellipse(32, 26, 10, 7, 1);
    p.ditherRect(28,24,12,8,1,2,2);
    p.rect(37, 10, 5, 12, 2); // raised bushy tail
    p.rect(38,11,3,10,1); p.px(39,10,0);
    // Body mass
    p.ellipse(22, 24, 12, 8, 1);
    p.ditherRect(16,22,12,8,1,2,2);
    // Neck & head
    p.rect(10,15,8,8,1);
    p.ellipse(12,13,7,6,1);
    p.ellipse(10,11,5,4,0); // snout highlight
    // Ears
    p.rect(8,  6,4,6,2); p.rect(9, 7,2,4,1);  // left ear
    p.rect(14, 6,4,6,2); p.rect(15,7,2,4,1); // right ear
    // Eye (amber glint)
    p.rect(9,13,3,2,3); p.px(10,13,'A');
    // Fangs / muzzle
    p.rect(6,20,3,2,0); p.rect(10,20,3,2,0); // left fang pair
    p.rect(7,22,2,3,0); p.rect(11,22,2,3,0);
    // Claws / legs
    p.rect(12,32,4,9,2); p.rect(13,33,2,7,1);
    p.rect(28,32,4,9,2); p.rect(29,33,2,7,1);
    p.rect(10,37,5,2,3); p.rect(26,37,5,2,3); // paw soles
    p.outlineAuto();
  }

  else if (spriteKey === 'GOBLIN') {
    // Shadow
    p.ellipse(24,42,12,2,2);
    // Stubby legs
    p.rect(14,30, 6,11,2); p.rect(15,31,4,9,1); p.rect(14,38,6,3,3);
    p.rect(28,30, 6,11,2); p.rect(29,31,4,9,1); p.rect(28,38,6,3,3);
    // Potbelly torso
    p.ellipse(24,24,10,9,2);
    p.ditherRect(17,20,14,10,1,2,2);
    p.ellipse(22,21,7,6,1);
    p.ellipse(20,18,4,3,0); // belly sheen
    // Arms — left holds club, right gestures
    p.rect(10,20,5,10,2); p.rect(11,21,3,8,1);  // left arm
    p.rect(33,20,5,10,2); p.rect(34,21,3,8,1);  // right arm
    // Club (left hand)
    p.rect(7,12,5,10,2); p.rect(8,13,3,8,1);
    p.ellipse(9,10,5,4,2); p.ellipse(9,10,3,2,1);
    for (const [sx,sy] of [[7,8],[11,7],[7,11],[12,10]]) p.px(sx,sy,0); // spikes
    // Head
    p.ellipse(24,13,8,7,1);
    p.ditherRect(18,10,12,8,1,2,2);
    // Huge bat ears
    p.rect(7, 8,8,5,1); p.rect(8, 9,5,3,0);  // left
    p.rect(33,8,8,5,1); p.rect(34,9,5,3,0); // right
    // Face: wicked eyes + big nose + snarl
    p.rect(18,11,4,3,3); p.px(19,12,'A');  // left eye
    p.rect(26,11,4,3,3); p.px(27,12,'A');  // right eye
    p.ellipse(24,16,3,2,2);               // flat nose
    p.rect(19,18,10,2,3);                 // wide mouth
    for (let tx=20;tx<=28;tx+=3) p.rect(tx,19,2,3,0); // teeth
    p.outlineAuto();
  }

  else if (spriteKey === 'WISP') {
    // Glowing spectral orb — no feet, floats
    const dy = af; // bob
    p.ellipse(24,22+dy,13,15,2);
    p.ellipse(24,20+dy,10,12,'A');
    p.ellipse(24,18+dy, 6, 8, 0);
    p.ellipse(24,16+dy, 3, 4, 1); // bright core
    // Wispy tendrils
    for (let i=0;i<5;i++) {
      const wx = 14+i*5;
      p.rect(wx, 34+dy, 2, 5+i%2, 2);
      p.px(wx,38+dy,'A');
    }
    // Dark hollow eyes
    p.rect(19,19+dy,4,4,3); p.rect(20,20+dy,2,2,0);
    p.rect(25,19+dy,4,4,3); p.rect(26,20+dy,2,2,0);
    p.outlineAuto();
  }

  else if (spriteKey === 'GARGOYLE') {
    // Shadow
    p.ellipse(24,42,12,2,2);
    // Stone wings spread
    p.ellipse(8,20,8,11,2); p.ditherRect(4,15,8,12,2,3,2); // left
    p.ellipse(40,20,8,11,2); p.ditherRect(36,15,8,12,2,3,2); // right
    // Wing membrane spines
    for (const [sx,sy] of [[4,16],[4,20],[4,25]]) { p.rect(sx,sy,2,2,0); }
    for (const [sx,sy] of [[42,16],[42,20],[42,25]]) { p.rect(sx,sy,2,2,0); }
    // Body
    p.ellipse(24,26,10,13,2);
    p.ditherRect(18,20,12,12,1,2,2);
    // Stone belly ridges
    for (let ry=22;ry<36;ry+=4) { p.rect(19,ry,10,2,1); p.rect(20,ry,8,1,0); }
    // Tail
    p.rect(29,34,5,8,2); p.px(33,41,0);
    // Head
    p.ellipse(24,14,7,6,1);
    p.ditherRect(19,10,10,8,1,2,2);
    // Horns
    p.rect(16, 4,3,8,0); p.rect(17,5,1,6,2);
    p.rect(29, 4,3,8,0); p.rect(30,5,1,6,2);
    // Face: glowing red eyes, beak/fang
    p.rect(19,12,4,3,3); p.px(20,13,'A'); // left eye glow
    p.rect(25,12,4,3,3); p.px(26,13,'A'); // right eye glow
    p.rect(21,18,6,3,2); // fang/beak
    for (const [tx,ty] of [[22,20],[24,20],[26,20]]) p.rect(tx,ty,2,3,0);
    p.outlineAuto();
  }

  else {
    // ══ RUNE SENTINEL (48×44) — armoured guardian ══
    // Shadow
    p.ellipse(24,42,12,2,2);
    // Heavy armoured legs
    p.rect(14,30,8,12,2); p.rect(15,31,6,10,1); // left leg
    p.rect(26,30,8,12,2); p.rect(27,31,6,10,1); // right leg
    p.rect(13,38,10,4,3); p.rect(25,38,10,4,3); // greaves/boots
    // Broad plate torso
    p.rect(12,14,24,18,2);
    p.ditherRect(16,18,16,10,1,2,2);
    p.rect(14,14,20,4,1); // chest plate top
    p.rect(21,16,6,4,0);  // chest insignia panel
    p.px(23,17,'A'); p.px(25,17,'A'); // rune eyes on chest
    // Pauldrons
    p.ellipse(10,18,6,5,1); p.rect(6,16,6,4,0); // left
    p.ellipse(38,18,6,5,1); p.rect(36,16,6,4,0); // right
    // Halberd (tall polearm on left)
    p.rect(5, 4,3,38,2); p.rect(6,4,1,37,1); // shaft
    p.rect(2, 2,8,8,1);  // axe blade top
    p.rect(3, 3,5,6,0);  // blade face
    p.rect(5,10,3,5,2);  // connection
    p.px(2,2,0); p.px(9,2,0); // blade tips
    // Tower shield (right side)
    p.rect(33,14,12,18,2); p.rect(34,15,10,16,1);
    p.rect(36,17,6,12,0); // inner shield panel
    p.px(39,23,'A');       // rune centre glyph
    // Helm
    p.rect(16,4,16,12,2);
    p.rect(17,5,14,8,1);
    p.rect(19,8,10,3,3);  // visor slit area
    p.rect(21,9,6,2,'A'); // glowing eye slit
    p.px(23,8,0); p.px(24,8,0); // visor detail
    // Gauntlets
    p.rect(6,26,7,8,2); p.rect(7,27,5,6,1); // left fist
    p.rect(35,26,7,8,2); p.rect(36,27,5,6,1); // right fist
    p.outlineAuto();
  }

  return p.canvas;
}
