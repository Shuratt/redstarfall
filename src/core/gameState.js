/**
 * Single Source of Truth for mutable runtime Game State.
 * Inputs: Initial character/map defaults or serialized save data.
 * Outputs: Normalized runtime state object.
 * Dependencies: ids.js, characters.js.
 */
import { CHAR_IDS, ITEM_IDS, MAP_IDS, QUEST_IDS } from '../data/ids.js';
import { CHARACTER_TEMPLATES } from '../data/characters.js';

export function createCharacterInstance(charId) {
  const tpl = CHARACTER_TEMPLATES[charId];
  if (!tpl) {
    throw new Error(`Unknown character template: ${charId}`);
  }
  return {
    id: tpl.id,
    name: tpl.name,
    race: tpl.race,
    className: tpl.className,
    level: 1,
    exp: 0,
    nextExp: 35,
    hp: tpl.baseStats.maxHp,
    mp: tpl.baseStats.maxMp,
    baseStats: { ...tpl.baseStats },
    equipment: { ...tpl.startingEquipment },
    skills: [...tpl.startingSkills],
  };
}

export function createInitialGameState() {
  return {
    version: 1,
    playTimeSeconds: 0,
    gold: 60,
    player: {
      mapId: MAP_IDS.STARFALL_VILLAGE,
      x: 8,
      y: 11,
      facing: 'DOWN',
      stepCounter: 0,
    },
    party: [createCharacterInstance(CHAR_IDS.KAEL)],
    inventory: [
      { itemId: ITEM_IDS.POTION, qty: 3 },
      { itemId: ITEM_IDS.ETHER, qty: 1 },
    ],
    quests: {
      [QUEST_IDS.Q_MAIN_STARFALL]: { status: 'ACTIVE', stage: 0 },
    },
    flags: {},
    secrets: [],
    openedChests: [],
    defeatedBosses: [],
    puzzleStates: {
      obs1fSwitches: [],
      obs2fSequence: [],
      pushedBlocks: {},
    },
  };
}

export function hydrateGameState(raw) {
  const fresh = createInitialGameState();
  if (!raw || typeof raw !== 'object') return fresh;
  return {
    ...fresh,
    ...raw,
    player: { ...fresh.player, ...(raw.player || {}) },
    party: Array.isArray(raw.party) && raw.party.length > 0 ? raw.party : fresh.party,
    inventory: Array.isArray(raw.inventory) ? raw.inventory : fresh.inventory,
    quests: { ...fresh.quests, ...(raw.quests || {}) },
    flags: { ...(raw.flags || {}) },
    secrets: Array.isArray(raw.secrets) ? raw.secrets : [],
    openedChests: Array.isArray(raw.openedChests) ? raw.openedChests : [],
    defeatedBosses: Array.isArray(raw.defeatedBosses) ? raw.defeatedBosses : [],
    puzzleStates: {
      ...fresh.puzzleStates,
      ...(raw.puzzleStates || {}),
      pushedBlocks: { ...(raw.puzzleStates?.pushedBlocks || {}) },
    },
  };
}
