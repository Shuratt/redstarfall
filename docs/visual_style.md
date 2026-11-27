# Red Starfall — Visual Style & Sequence Registry

## 1. 4-Tone Game Boy Aesthetic
- **Palette structure (`src/ui/palette.js`):**
  - `c0`: Lightest background / highlight tone
  - `c1`: Mid-light tone (grass dither, bevels, subtle detail)
  - `c2`: Mid-dark tone (foliage, brick walls, armor shading)
  - `c3`: Darkest near-black tone (crisp 1px outlines, drop shadows, high-contrast text)
  - `accent`: Crimson starlight accent (used sparingly for fallen star, boss cores, criticals; maps to `c3` in `CLASSIC_DMG`)
- **Outlines & Shadows:**
  - All characters, NPCs, chests, and battle enemies have a 1px `c3` dark silhouette/outline and a grounded `c2`/`c3` drop shadow beneath them.
- **Dithering & Textures (`src/ui/pixel_fx.js`):**
  - Checkerboard 2x2 and 4x4 dither patterns for grass tufts, tree canopies, stone bricks, sky gradients, and battle arenas.

## 2. Pixel-Art Matrix System (`src/data/sprites.js` & `src/ui/spriteRenderer.js`)
- All tiles (16×16), characters (16×16), enemies (18×13 to 24×16), and bosses (`AUTOMATON`, `MALAKOR`, rendered at 2× crisp integer scale) are defined as indexed character matrices (`'0'..'3'`, `'A'` accent, `'.'` transparent) in `src/data/sprites.js`.
- `SpriteRenderer` compiles each matrix once per palette into an offscreen `<canvas>` cache and blits with `imageSmoothingEnabled = false`.

## 3. Cutscene & Animated Sequence Registry (`src/data/cutscenes.js`)
| ID | Trigger | Purpose |
|---|---|---|
| `INTRO_STARFALL` | New Game start | Opening sky starfall + camera pan into Starfall Village |
| `PUZZLE_UNSEAL` | Observatory 1F/2F seal solved | Runic flash, shake, and barrier unsealing |
| `MALAKOR_CONFRONTATION` | Interacting with Malakor on 2F | Camera pan to altar + boss intro before battle |
| `ENDING_SEQUENCE` | Defeating Malakor | Star purification, village epilogue montage, and credits |
