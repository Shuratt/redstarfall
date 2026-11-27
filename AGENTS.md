# Red Starfall — Architecture & Agent Guide

**Red Starfall** is a classic Game Boy-style fantasy RPG built with modular vanilla HTML5, CSS3, and ES Modules (JavaScript), with zero external runtime dependencies.

## 1. Quick Start & Commands

Run locally from the repository root with any static HTTP server:

```bash
python3 -m http.server 8080
# or
npx serve .
```

Then open `http://localhost:8080` in a modern browser.

### Verification Script (Node.js)
Run the data & ID integrity check (verifies all map warps, quest references, loot/shop items, enemy encounters, and skills resolve to valid IDs):

```bash
node scripts/verify-data.mjs
```

---

## 2. Directory Structure

```text
redstarfall/
├── AGENTS.md                 # Architecture map, conventions, schemas, invariants
├── STYLE.md                  # 4-tone Game Boy palette HEX, grid sizes, ComfyUI workflow rules
├── docs/
│   └── visual_style.md       # 4-tone Game Boy visual conventions & cutscene registry
├── style_refs/               # Visual reference images & extracted pixel-art exemplars
├── assets_src/               # Per-category (_standards/) & per-asset (<id_asset>/) visual references
├── pipeline/
│   ├── workflow_api.json     # ComfyUI API workflow (IPAdapter + PixelArt checkpoint)
│   ├── generate_assets.py    # ComfyUI orchestrator, nearest-neighbor quantizer & sheet packer
│   └── output/               # Generated sprite sheets & animations.json
├── index.html                # Entry point (Game Boy shell + 160x144 canvas + UI overlays)
├── styles/
│   ├── main.css              # Game Boy bezel, responsive scaling, pixel-perfect canvas, retro typography
│   └── ui.css                # Dialogues, battle HUD, menus, inventory, quest log, save slots
├── scripts/
│   └── verify-data.mjs       # Static integrity test for all IDs, maps, quests, and combat data
└── src/
    ├── main.js               # Bootstrap: wires core, systems, UI, and starts game loop
    ├── core/
    │   ├── eventBus.js       # Pub/Sub event bus for decoupled communication
    │   ├── stateMachine.js   # Global game state machine (BOOT, TITLE, EXPLORE, DIALOGUE, BATTLE, MENU, GAME_OVER, VICTORY)
    │   ├── gameLoop.js       # Fixed-timestep / delta-clamped requestAnimationFrame loop
    │   ├── inputManager.js   # Keyboard + on-screen Game Boy D-Pad/A/B/Start/Select bindings
    │   ├── audioEngine.js    # Web Audio API 8-bit chiptune synthesizer (music + SFX + mute/volume)
    │   ├── saveManager.js    # 3-slot localStorage persistence + JSON export/import
    │   └── gameState.js      # Single source of truth for mutable runtime state & factory/hydration
    ├── data/
    │   ├── ids.js            # Centralized registry of ALL IDs (maps, chars, items, skills, enemies, quests, flags, events)
    │   ├── characters.js     # Playable party definitions, races, classes, base stats, growth curves
    │   ├── items.js          # Consumables, key items, weapons, armors, accessories
    │   ├── skills.js         # Physical skills, astral/elemental spells, healing, buffs/debuffs
    │   ├── enemies.js        # Regular enemies, encounter tables, bosses & AI patterns
    │   ├── quests.js         # Main & side quest definitions, objectives, rewards, secret registry
    │   ├── dialogues.js      # NPC & event dialogue trees with conditional flags
    │   └── maps.js           # Tilemaps, collisions, warps, NPCs, chests, puzzles, secrets
    ├── systems/
    │   ├── explorationSystem.js  # Grid movement, tile collision, NPC/chest/warp/secret interaction, random encounters
    │   ├── puzzleSystem.js       # Switches, pushable blocks, sequence pedestals, barrier unlocking
    │   ├── partySystem.js        # Party management (up to 3), equipment stats, leveling, inventory, shop
    │   ├── combatSystem.js       # Turn-based 3v3 combat engine, status effects, boss AI, loot/EXP
    │   └── questSystem.js        # Quest tracking, objective completion, secret discovery tracking
    └── ui/
        ├── palette.js        # Game Boy 4-shade palettes (Red Starfall DMG, Classic DMG, Pocket)
        ├── spriteRenderer.js # Procedural 16x16 & 8x8 pixel-art tile/character/enemy/boss renderer
        ├── vfxManager.js     # Screen shake, hit flash, spell particles, floating damage numbers, transitions
        ├── bootScreen.js     # Animated "RED STARFALL" Game Boy boot sequence
        ├── hudRenderer.js    # Overworld HUD, dialogue box, battle UI, party/equip/quest/save/shop menus
        └── uiController.js   # Coordinates UI screens & binds DOM/canvas interactions to systems
```

---

## 3. Core Conventions & Invariants

1. **Centralized IDs (`src/data/ids.js`):**
   - Never use raw magic strings for map IDs, item IDs, skill IDs, enemy IDs, quest IDs, character IDs, flag names, or event names. Import from `ids.js`.
2. **Global States (`STATE_IDS` in `src/data/ids.js`):**
   - `BOOT` -> `TITLE` -> `EXPLORE` <-> `DIALOGUE` / `MENU` / `SHOP` / `BATTLE` -> `GAME_OVER` / `VICTORY`.
3. **Event Bus (`src/core/eventBus.js`):**
   - Systems emit domain events (`EVENT_IDS.QUEST_UPDATED`, `EVENT_IDS.SECRET_FOUND`, `EVENT_IDS.BATTLE_WON`, `EVENT_IDS.PLAY_SFX`, etc.). UI and Audio subscribe without tight coupling.
4. **Save Schema Invariant (`src/core/saveManager.js`):**
   - Save version `SAVE_VERSION = 1`. All mutable progression lives in `gameState` (`player`, `party`, `inventory`, `gold`, `quests`, `flags`, `secrets`, `openedChests`, `defeatedBosses`, `playTimeSeconds`).
5. **Pixel Resolution:**
   - Internal canvas is `160x144` pixels (`10x9` tiles of `16x16` px). All canvas drawing uses integer coordinates (`Math.floor` / `| 0`) to prevent sub-pixel blur.
6. **Party Limit:**
   - Maximum active party size is **3** (`MAX_PARTY_SIZE = 3`).
   - Maximum enemies per battle is **3**.

---

## 4. Module Responsibilities (Quick Lookup)

| Need to change... | Look in... |
|---|---|
| Controls / keybindings | `src/core/inputManager.js` |
| Music / 8-bit SFX | `src/core/audioEngine.js` |
| Save slots / JSON backup | `src/core/saveManager.js` |
| Add a map, NPC, chest, or secret | `src/data/ids.js` + `src/data/maps.js` + `src/data/dialogues.js` |
| Add a puzzle | `src/systems/puzzleSystem.js` + `src/data/maps.js` |
| Add a weapon, armor, or item | `src/data/ids.js` + `src/data/items.js` |
| Add a character or class | `src/data/ids.js` + `src/data/characters.js` |
| Combat formulas / boss AI | `src/systems/combatSystem.js` + `src/data/enemies.js` |
| Quests & secrets | `src/systems/questSystem.js` + `src/data/quests.js` |
| Sprites / tiles / VFX | `src/ui/spriteRenderer.js` + `src/ui/vfxManager.js` |
| Menus / Battle UI / Dialogues | `src/ui/hudRenderer.js` + `src/ui/uiController.js` |
