/**
 * Exploration, Map Navigation, Collisions, Interactions & Encounters System.
 * Inputs: gameState, input direction/interact, map definitions.
 * Outputs: Moves player, triggers warps, dialogues, chests, puzzles, secrets, and battles.
 * Dependencies: ids.js, maps.js, dialogues.js, enemies.js, items.js, puzzleSystem.js, partySystem.js, questSystem.js.
 */
import {
  CHAR_IDS,
  ENEMY_IDS,
  EVENT_IDS,
  FLAG_IDS,
  ITEM_IDS,
  MAP_IDS,
  QUEST_IDS,
  SECRET_IDS,
  SFX_IDS,
  STATE_IDS,
} from '../data/ids.js';
import { MAPS } from '../data/maps.js';
import { DIALOGUES } from '../data/dialogues.js';
import { ENCOUNTER_TABLES } from '../data/enemies.js';
import { ITEMS } from '../data/items.js';

const DIR_DELTA = {
  UP: { dx: 0, dy: -1 },
  DOWN: { dx: 0, dy: 1 },
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
};

export class ExplorationSystem {
  constructor({ eventBus, stateMachine, puzzleSystem, partySystem, questSystem, uiBridge }) {
    this.eventBus = eventBus;
    this.stateMachine = stateMachine;
    this.puzzleSystem = puzzleSystem;
    this.partySystem = partySystem;
    this.questSystem = questSystem;
    this.uiBridge = uiBridge;
    this.moveCooldown = 0;
  }

  getCurrentMap(gameState) {
    return MAPS[gameState.player.mapId];
  }

  isTileWalkable(gameState, mapData, x, y, ignorePlayer = false) {
    if (x < 0 || y < 0 || x >= mapData.width || y >= mapData.height) return false;
    const tile = mapData.grid[y][x];
    if (tile === '#' || tile === '~') return false;

    if (tile === 'D') {
      const door = (mapData.doors || []).find((d) => d.x === x && d.y === y);
      if (!door || !gameState.flags[door.flag]) return false;
    }
    if (tile === 'B') {
      const barrier = (mapData.barriers || []).find((b) => b.x === x && b.y === y);
      if (!barrier || !gameState.flags[barrier.flag]) return false;
    }
    if (tile === 'C') {
      const sw = (mapData.secretWalls || []).find((s) => s.x === x && s.y === y);
      if (!sw || !gameState.flags[sw.flag]) return false;
    }

    if (!ignorePlayer && gameState.player.x === x && gameState.player.y === y) return false;

    // NPCs
    for (const npc of mapData.npcs || []) {
      if (npc.hideIfFlag && gameState.flags[npc.hideIfFlag]) continue;
      if (npc.x === x && npc.y === y) return false;
    }

    // Chests
    for (const chest of mapData.chests || []) {
      if (chest.x === x && chest.y === y) return false;
    }

    // Puzzles
    for (const p of mapData.puzzles || []) {
      if (p.type === 'BLOCK') {
        const pos = this.puzzleSystem.getBlockPos(gameState, mapData.id, p);
        if (pos.x === x && pos.y === y) return false;
      } else if (p.type === 'SWITCH' || p.type === 'PEDESTAL') {
        if (p.x === x && p.y === y) return false;
      }
    }

    return true;
  }

  tryMove(gameState, dir) {
    if (this.moveCooldown > 0) return;
    const mapData = this.getCurrentMap(gameState);
    gameState.player.facing = dir;
    const { dx, dy } = DIR_DELTA[dir];
    const nx = gameState.player.x + dx;
    const ny = gameState.player.y + dy;

    // Check pushable block
    const block = (mapData.puzzles || []).find((p) => {
      if (p.type !== 'BLOCK') return false;
      const pos = this.puzzleSystem.getBlockPos(gameState, mapData.id, p);
      return pos.x === nx && pos.y === ny;
    });

    if (block) {
      const pushed = this.puzzleSystem.tryPushBlock(
        gameState,
        mapData,
        block,
        dx,
        dy,
        (tx, ty, ignorePlayer) => this.isTileWalkable(gameState, mapData, tx, ty, ignorePlayer)
      );
      this.moveCooldown = 0.18;
      if (pushed && gameState.flags[FLAG_IDS.OBS_1F_SWITCHES_SOLVED]) {
        this.uiBridge.showDialogue(['The stone block clicks into the plate! The Runic Barrier vanished!']);
      }
      return;
    }

    if (!this.isTileWalkable(gameState, mapData, nx, ny, true)) {
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.BUMP });
      this.moveCooldown = 0.16;
      return;
    }

    gameState.player.x = nx;
    gameState.player.y = ny;
    gameState.player.stepCounter += 1;
    this.moveCooldown = 0.13;
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.STEP });

    // Check warp
    const warp = (mapData.warps || []).find((w) => w.x === nx && w.y === ny);
    if (warp) {
      this._warpTo(gameState, warp);
      return;
    }

    // Check random encounter
    if (mapData.hasEncounters && gameState.player.stepCounter >= 6) {
      const rate = mapData.encounterRate || 0.1;
      if (Math.random() < rate) {
        gameState.player.stepCounter = 0;
        const table = ENCOUNTER_TABLES[mapData.id];
        if (table && table.length > 0) {
          const group = table[Math.floor(Math.random() * table.length)];
          this.stateMachine.transition(STATE_IDS.BATTLE, { enemyIds: group, isBoss: false });
        }
      }
    }
  }

  _warpTo(gameState, warp) {
    gameState.player.mapId = warp.targetMap;
    gameState.player.x = warp.targetX;
    gameState.player.y = warp.targetY;
    gameState.player.facing = warp.facing || 'DOWN';
    gameState.player.stepCounter = 0;

    const nextMap = MAPS[warp.targetMap];
    // Reset un-solved pushable blocks on map entry to prevent block soft-locks
    if (warp.targetMap === MAP_IDS.SUNKEN_OBSERVATORY_1F && !gameState.flags[FLAG_IDS.OBS_1F_SWITCHES_SOLVED]) {
      delete gameState.puzzleStates.pushedBlocks[`${MAP_IDS.SUNKEN_OBSERVATORY_1F}:blk1`];
    }
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.DOOR });
    this.eventBus.emit(EVENT_IDS.MAP_CHANGED, { mapId: warp.targetMap, mapName: nextMap.name });
    this.eventBus.emit(EVENT_IDS.PLAY_MUSIC, { musicId: nextMap.music });
    this.eventBus.emit(EVENT_IDS.TOAST, { text: nextMap.name });

    if (warp.targetMap === MAP_IDS.SUNKEN_OBSERVATORY_1F) {
      this.questSystem.startOrAdvance(gameState, QUEST_IDS.Q_MAIN_STARFALL, 2);
    }
  }

  interact(gameState) {
    const mapData = this.getCurrentMap(gameState);
    const { dx, dy } = DIR_DELTA[gameState.player.facing];
    const tx = gameState.player.x + dx;
    const ty = gameState.player.y + dy;

    // 1. NPC
    const npc = (mapData.npcs || []).find(
      (n) => !(n.hideIfFlag && gameState.flags[n.hideIfFlag]) && n.x === tx && n.y === ty
    );
    if (npc) {
      this._handleNpcAction(gameState, npc);
      return;
    }

    // 2. Chest
    const chest = (mapData.chests || []).find((c) => c.x === tx && c.y === ty);
    if (chest) {
      this._openChest(gameState, chest);
      return;
    }

    // 3. Locked Door
    const door = (mapData.doors || []).find((d) => d.x === tx && d.y === ty && !gameState.flags[d.flag]);
    if (door) {
      if (this.partySystem.hasItem(gameState, door.keyItem)) {
        this.partySystem.removeItem(gameState, door.keyItem, 1);
        gameState.flags[door.flag] = true;
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.DOOR });
        this.uiBridge.showDialogue([`Unlocked the door with ${ITEMS[door.keyItem].name}!`]);
      } else {
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.BUMP });
        this.uiBridge.showDialogue([`It is locked. Requires ${ITEMS[door.keyItem].name}.`]);
      }
      return;
    }

    // 4. Cracked Secret Wall
    const sw = (mapData.secretWalls || []).find((s) => s.x === tx && s.y === ty && !gameState.flags[s.flag]);
    if (sw) {
      gameState.flags[sw.flag] = true;
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.PUZZLE });
      this.questSystem.discoverSecret(gameState, sw.secretId);
      this.uiBridge.showDialogue(['The cracked wall crumbles away, revealing a hidden chamber!']);
      return;
    }

    // 5. Puzzles (Switches & Pedestals)
    const puzzle = (mapData.puzzles || []).find(
      (p) => (p.type === 'SWITCH' || p.type === 'PEDESTAL') && p.x === tx && p.y === ty
    );
    if (puzzle) {
      const msg = this.puzzleSystem.interactPuzzle(gameState, puzzle);
      if (msg) {
        this.uiBridge.showDialogue([msg]);
      }
    }
  }

  _openChest(gameState, chest) {
    if (gameState.openedChests.includes(chest.id)) {
      this.uiBridge.showDialogue(['The chest is empty.']);
      return;
    }
    gameState.openedChests.push(chest.id);
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CHEST });

    const parts = [];
    if (chest.itemId) {
      this.partySystem.addItem(gameState, chest.itemId, chest.qty || 1);
      const itemName = ITEMS[chest.itemId]?.name || chest.itemId;
      parts.push(`${chest.qty > 1 ? chest.qty + 'x ' : ''}${itemName}`);
    }
    if (chest.bonusItemId) {
      this.partySystem.addItem(gameState, chest.bonusItemId, 1);
      parts.push(ITEMS[chest.bonusItemId]?.name || chest.bonusItemId);
    }
    if (chest.gold > 0) {
      gameState.gold += chest.gold;
      parts.push(`${chest.gold} Gold`);
    }

    if (chest.secretId) {
      this.questSystem.discoverSecret(gameState, chest.secretId);
    }
    if (chest.itemId === ITEM_IDS.ASTRAL_LENS) {
      this.questSystem.startOrAdvance(gameState, QUEST_IDS.Q_SIDE_LOST_LENS, 2);
    }

    this.uiBridge.showDialogue([`Opened the chest! Found ${parts.join(' and ')}!`]);
  }

  _handleNpcAction(gameState, npc) {
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CONFIRM });
    switch (npc.action) {
      case 'ELDER':
        if (gameState.flags[FLAG_IDS.MALAKOR_DEFEATED]) {
          this.uiBridge.showDialogue(DIALOGUES.ELDER_AFTER_VICTORY);
        } else {
          gameState.flags[FLAG_IDS.ELDER_SPOKEN] = true;
          this.questSystem.startOrAdvance(gameState, QUEST_IDS.Q_MAIN_STARFALL, 1);
          this.uiBridge.showDialogue(DIALOGUES.ELDER_INTRO);
        }
        break;
      case 'HEALER':
        this.partySystem.healPartyFull(gameState);
        this.uiBridge.showDialogue(DIALOGUES.HEALER_MSG);
        break;
      case 'HEALING_SPRING':
        this.partySystem.healPartyFull(gameState);
        this.uiBridge.showDialogue(DIALOGUES.HEALING_SPRING);
        break;
      case 'SHOP':
        this.stateMachine.transition(STATE_IDS.SHOP);
        break;
      case 'SAVE':
        this.uiBridge.openSaveMenu();
        break;
      case 'SIGN_BOARD':
        this.uiBridge.showDialogue(DIALOGUES.NOTICE_BOARD);
        break;
      case 'TABLET_2F':
        this.uiBridge.showDialogue(DIALOGUES.TABLET_2F);
        break;
      case 'RECRUIT_LYRA':
        this.uiBridge.showDialogue(DIALOGUES.LYRA_RECRUIT, () => {
          gameState.flags[FLAG_IDS.LYRA_RECRUITED] = true;
          this.partySystem.recruitMember(gameState, CHAR_IDS.LYRA);
          this.uiBridge.showDialogue(DIALOGUES.LYRA_JOINED);
        });
        break;
      case 'RECRUIT_BRAM':
        this.questSystem.startOrAdvance(gameState, QUEST_IDS.Q_SIDE_WATCHTOWER, 1);
        this.uiBridge.showDialogue(DIALOGUES.BRAM_HELP, () => {
          this.stateMachine.transition(STATE_IDS.BATTLE, {
            enemyIds: [ENEMY_IDS.GOBLIN_SCOUT, ENEMY_IDS.GOBLIN_SCOUT, ENEMY_IDS.SHADOW_WOLF],
            isBoss: false,
            onVictory: () => {
              gameState.flags[FLAG_IDS.WATCHTOWER_CLEARED] = true;
              gameState.flags[FLAG_IDS.BRAM_RECRUITED] = true;
              this.partySystem.recruitMember(gameState, CHAR_IDS.BRAM);
              this.questSystem.startOrAdvance(gameState, QUEST_IDS.Q_SIDE_WATCHTOWER, 2);
              this.uiBridge.showDialogue(DIALOGUES.BRAM_JOINED);
            },
          });
        });
        break;
      case 'SCHOLAR':
        if (gameState.flags[FLAG_IDS.LOST_LENS_RETURNED]) {
          this.uiBridge.showDialogue(DIALOGUES.MIRA_DONE);
        } else if (this.partySystem.hasItem(gameState, ITEM_IDS.ASTRAL_LENS)) {
          this.partySystem.removeItem(gameState, ITEM_IDS.ASTRAL_LENS, 1);
          this.partySystem.addItem(gameState, ITEM_IDS.ASTRAL_ROD, 1);
          gameState.gold += 120;
          gameState.flags[FLAG_IDS.LOST_LENS_RETURNED] = true;
          this.questSystem.startOrAdvance(gameState, QUEST_IDS.Q_SIDE_LOST_LENS, 2);
          this.uiBridge.showDialogue(DIALOGUES.MIRA_COMPLETE);
        } else {
          this.questSystem.startOrAdvance(gameState, QUEST_IDS.Q_SIDE_LOST_LENS, 1);
          this.uiBridge.showDialogue(DIALOGUES.MIRA_START);
        }
        break;
      case 'BOSS_AUTOMATON':
        this.uiBridge.showDialogue(
          ['Ancient Shadow Automaton awakens! Its crimson core hums with dark energy!'],
          () => {
            this.stateMachine.transition(STATE_IDS.BATTLE, {
              enemyIds: [ENEMY_IDS.SHADOW_AUTOMATON],
              isBoss: true,
              onVictory: () => {
                gameState.flags[FLAG_IDS.AUTOMATON_DEFEATED] = true;
                gameState.defeatedBosses.push(ENEMY_IDS.SHADOW_AUTOMATON);
                this.questSystem.discoverSecret(gameState, SECRET_IDS.SEC_SHADOW_AUTOMATON);
              },
            });
          }
        );
        break;
      case 'BOSS_MALAKOR':
        this.uiBridge.showDialogue(
          [
            'Malakor: So, mortals dare climb the Sunken Observatory?',
            'Malakor: Witness the fury of the Red Starfall!',
          ],
          () => {
            this.stateMachine.transition(STATE_IDS.BATTLE, {
              enemyIds: [ENEMY_IDS.MALAKOR_THE_FALLEN],
              isBoss: true,
              onVictory: () => {
                gameState.flags[FLAG_IDS.MALAKOR_DEFEATED] = true;
                gameState.defeatedBosses.push(ENEMY_IDS.MALAKOR_THE_FALLEN);
                this.questSystem.startOrAdvance(gameState, QUEST_IDS.Q_MAIN_STARFALL, 3);
                this.stateMachine.transition(STATE_IDS.VICTORY);
              },
            });
          }
        );
        break;
      default:
        break;
    }
  }

  update(dt) {
    if (this.moveCooldown > 0) {
      this.moveCooldown = Math.max(0, this.moveCooldown - dt);
    }
  }
}
