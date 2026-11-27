# Red Starfall — Visual Style & Asset Pipeline Rules (`STYLE.md`)

## 1. Exact 4-Tone Game Boy Palette
Maximum **4 core tones** (+1 optional crimson accent for the Fallen Star & Boss cores):

| Token | Matrix Key | HEX | Role |
|---|---|---|---|
| `c0` | `'0'` | `#e0f8d0` | Brightest mint-cream highlight (cobblestones, faces, flowers, window panes, highlights) |
| `c1` | `'1'` | `#88c070` | Primary sage-green ground (grass base, clapboard midtone, subtle shading) |
| `c2` | `'2'` | `#346856` | Deep teal-forest (roof shingles, tree foliage, grass tufts, mortar, tent shade) |
| `c3` | `'3'` | `#081820` | Darkest near-black teal (1px crisp outlines, under-eave shadows, drop shadows, text) |
| `accent` | `'A'` | `#c92a2a` | Crimson starlight (only for Red Starfall omen, save crystal, boss cores; maps to `c3` in `CLASSIC_DMG`) |

---

## 2. Grid, Proportions & Light Direction
- **Canvas resolution:** `160×144` px (`10×9` visible tiles of `16×16` px), integer-scaled with `image-rendering: pixelated`.
- **Light direction:** **Top-Left (`↖`)**. Top-left edges of boulders, trees, roofs, and chests receive `c0` highlights; bottom-right undersides cast `c2`/`c3` shadows.
- **Standard sizes:**
  - Terrain & Props: `16×16` px
  - Overworld Characters & NPCs: `16×16` px (compact chibi proportions, full `1px` `c3` outline)
  - Multi-tile Structures: Cottage `48×48` (`3×3`), Tent `32×32` (`2×2`)
  - Regular Battle Enemies: `18×13` to `20×13` px
  - Bosses (`AUTOMATON`, `MALAKOR`): `24×16` to `26×16` base matrix rendered at `2×` crisp integer scale (`48×32` / `52×32`)

---

## 3. Output & Rendering Rules
- **No anti-aliasing:** Always use nearest-neighbor scaling (`imageSmoothingEnabled = false`) and exact palette quantization.
- **Transparency:** Entity sprites (characters, enemies, bosses, props, chests) must have transparent backgrounds (`'.'` in matrices / alpha `0` in PNGs).
- **Ground contrast:** Overworld grass uses `c1` (`#88c070`) as base so `c0` cobblestones, flowers, and character faces pop cleanly without visual noise.

---

## 4. ComfyUI Workflow Mapping (`pipeline/`)
- **Workflow file:** `pipeline/workflow_api.json` (API format).
- **Exposed parameters:**
  - Node `3` (`KSampler`): `seed`, `steps`, `cfg`
  - Node `5` (`EmptyLatentImage`): `width`, `height`
  - Node `6` (`CLIPTextEncode` Positive): `text` (asset prompt)
  - Node `10` (`LoadImage`): `image` (reference from `style_refs/reference_village.jpg`)
- **Orchestration & Post-Processing:** `python3 pipeline/generate_assets.py`
  - Submits `workflow_api.json` to `http://127.0.0.1:8188`, awaits completion, applies nearest-neighbor grid alignment (`16x16` / `32x32`), quantizes to the exact 4-tone HEX palette, packs a sprite sheet PNG, and emits `animations.json` (`frame`, `w`, `h`, `fps`).
  - Supports `--offline-pack` to generate sprite sheets and `style_refs/` exemplars directly from `src/data/sprites.js` when ComfyUI is not running locally.
