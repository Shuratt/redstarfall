/**
 * Tilemaps, Collisions, Warps, NPCs, Chests, Puzzles, and Secrets.
 * Tile legend:
 *  '.' = Grass / Floor (walkable)
 *  ',' = Path / Stone tile (walkable)
 *  '#' = Wall / Tree / Cliff (solid)
 *  '~' = Water / Chasm (solid)
 *  'D' = Door / Gate (solid until flag)
 *  'B' = Runic Barrier (solid until puzzle flag)
 *  'C' = Cracked Wall (solid until secret flag, interactable)
 *  'F' = False Tree / Secret Passage (walkable, looks like tree!)
 *  'S' = Stairs / Warp pad (walkable)
 *  'H' = Healing Spring (interactable)
 *  'V' = Save Crystal (interactable)
 * Dependencies: ids.js.
 */
import { ENEMY_IDS, FLAG_IDS, ITEM_IDS, MAP_IDS, MUSIC_IDS, SECRET_IDS } from './ids.js';

export const MAPS = {
  [MAP_IDS.STARFALL_VILLAGE]: {
    id: MAP_IDS.STARFALL_VILLAGE,
    name: 'Starfall Village',
    music: MUSIC_IDS.OVERWORLD,
    hasEncounters: false,
    width: 18,
    height: 14,
    grid: [
      '########SS########',
      '#T..###.,,..##R.T#',
      '#|--###.,,......##',
      '#|..###.,,..##..##',
      '#|......,,..##...#',
      '#|..,,,,,,,,,,,,.#',
      '#|..,,,......,,,.#',
      '#...,,,....=.,,,F#',
      '#..,,,,,,,,,,,,#.#',
      '#....,,,,,,,,..#.#',
      '#.R#.,,,,,,,.###.#',
      '#T##.,,,..,,,....#',
      '#.......,,.......#',
      '##################',
    ],
    structures: [
      { type: 'HOUSE', x: 4, y: 1 },
      { type: 'TENT', x: 12, y: 3 },
    ],
    warps: [
      { x: 8, y: 0, targetMap: MAP_IDS.ASHEN_WOODS, targetX: 9, targetY: 14, facing: 'UP' },
      { x: 9, y: 0, targetMap: MAP_IDS.ASHEN_WOODS, targetX: 10, targetY: 14, facing: 'UP' },
    ],
    npcs: [
      { id: 'ELDER', name: 'Elder Thorne', x: 5, y: 4, sprite: 'NPC_ELDER', action: 'ELDER' },
      { id: 'HEALER', name: 'Sister Aria', x: 4, y: 6, sprite: 'NPC_HEALER', action: 'HEALER' },
      { id: 'MERCHANT', name: 'Trader Finn', x: 13, y: 5, sprite: 'NPC_MERCHANT', action: 'SHOP' },
      { id: 'LYRA_NPC', name: 'Lyra', x: 5, y: 9, sprite: 'LYRA', action: 'RECRUIT_LYRA', hideIfFlag: FLAG_IDS.LYRA_RECRUITED },
      { id: 'SCHOLAR', name: 'Scholar Mira', x: 12, y: 9, sprite: 'NPC_SCHOLAR', action: 'SCHOLAR' },
      { id: 'BOARD', name: 'Notice Board', x: 10, y: 11, sprite: 'SIGN', action: 'SIGN_BOARD' },
      { id: 'SAVE_VIL', name: 'Save Crystal', x: 7, y: 7, sprite: 'CRYSTAL', action: 'SAVE' },
    ],
    chests: [
      {
        id: 'CHEST_VIL_SECRET',
        x: 16,
        y: 9,
        itemId: ITEM_IDS.HI_POTION,
        qty: 1,
        gold: 50,
        secretId: SECRET_IDS.SEC_VILLAGE_GROVE,
      },
    ],
    puzzles: [],
    secretWalls: [],
  },

  [MAP_IDS.ASHEN_WOODS]: {
    id: MAP_IDS.ASHEN_WOODS,
    name: 'Ashen Woods',
    music: MUSIC_IDS.OVERWORLD,
    hasEncounters: true,
    encounterRate: 0.11,
    width: 20,
    height: 16,
    grid: [
      '########SS##########',
      '#T......,,.......T.#',
      '#.####..,,..#####..#',
      '#.#--...,,......#..#',
      '#.#.##..,,,,,,..#R.#',
      '#...##..,,,,,,..#..#',
      '#..R....,,.........#',
      '#.###...,,...####..#',
      '#.#.....,,......#..#',
      '#.#..,,,,,,,,...#..#',
      '#....,,,,,,,,...F..#',
      '#.####..,,..#####..#',
      '#T......,,......#..#',
      '#.......,,......#..#',
      '#..R....,,.......T.#',
      '########SS##########',
    ],
    warps: [
      { x: 8, y: 15, targetMap: MAP_IDS.STARFALL_VILLAGE, targetX: 8, targetY: 1, facing: 'DOWN' },
      { x: 9, y: 15, targetMap: MAP_IDS.STARFALL_VILLAGE, targetX: 9, targetY: 1, facing: 'DOWN' },
      { x: 8, y: 0, targetMap: MAP_IDS.SUNKEN_OBSERVATORY_1F, targetX: 9, targetY: 14, facing: 'UP' },
      { x: 9, y: 0, targetMap: MAP_IDS.SUNKEN_OBSERVATORY_1F, targetX: 10, targetY: 14, facing: 'UP' },
    ],
    npcs: [
      { id: 'BRAM_NPC', name: 'Bram', x: 3, y: 4, sprite: 'BRAM', action: 'RECRUIT_BRAM', hideIfFlag: FLAG_IDS.BRAM_RECRUITED },
    ],
    chests: [
      {
        id: 'CHEST_WOODS_POTION',
        x: 15,
        y: 3,
        itemId: ITEM_IDS.ETHER,
        qty: 2,
        gold: 30,
      },
      {
        id: 'CHEST_WOODS_SECRET',
        x: 17,
        y: 12,
        itemId: ITEM_IDS.SECRET_RING,
        qty: 1,
        gold: 0,
        secretId: SECRET_IDS.SEC_WOODS_CLEARING,
      },
    ],
    puzzles: [],
    secretWalls: [],
  },

  [MAP_IDS.SUNKEN_OBSERVATORY_1F]: {
    id: MAP_IDS.SUNKEN_OBSERVATORY_1F,
    name: 'Observatory 1F',
    music: MUSIC_IDS.DUNGEON,
    hasEncounters: true,
    encounterRate: 0.12,
    width: 20,
    height: 16,
    grid: [
      '########SS##########',
      '#########D##########',
      '#.######.B.#######.#',
      '#.#......,......#..#',
      '#.#......,......#..#',
      '#.#......,......#..#',
      '#C#...#######...#..#',
      '#.#...#.....#...#..#',
      '#.#.........#......#',
      '#.#...#.....#...#..#',
      '#.#...#######...#..#',
      '#..................#',
      '#.###..........###.#',
      '#..................#',
      '#........,,........#',
      '########SS##########',
    ],
    warps: [
      { x: 8, y: 15, targetMap: MAP_IDS.ASHEN_WOODS, targetX: 8, targetY: 1, facing: 'DOWN' },
      { x: 9, y: 15, targetMap: MAP_IDS.ASHEN_WOODS, targetX: 9, targetY: 1, facing: 'DOWN' },
      { x: 8, y: 0, targetMap: MAP_IDS.SUNKEN_OBSERVATORY_2F, targetX: 9, targetY: 14, facing: 'UP' },
      { x: 9, y: 0, targetMap: MAP_IDS.SUNKEN_OBSERVATORY_2F, targetX: 10, targetY: 14, facing: 'UP' },
    ],
    doors: [
      { x: 9, y: 1, flag: FLAG_IDS.OBS_1F_DOOR_OPEN, keyItem: ITEM_IDS.OBSERVATORY_KEY },
    ],
    barriers: [
      { x: 9, y: 2, flag: FLAG_IDS.OBS_1F_SWITCHES_SOLVED },
    ],
    secretWalls: [
      { x: 2, y: 6, flag: FLAG_IDS.OBS_SECRET_WALL_1F, secretId: SECRET_IDS.SEC_OBSERVATORY_VAULT },
    ],
    puzzles: [
      { type: 'SWITCH', id: 'sw1', x: 4, y: 4, group: 'obs1fSwitches', flag: FLAG_IDS.OBS_1F_SWITCHES_SOLVED, requiredCount: 3 },
      { type: 'SWITCH', id: 'sw2', x: 15, y: 4, group: 'obs1fSwitches', flag: FLAG_IDS.OBS_1F_SWITCHES_SOLVED, requiredCount: 3 },
      { type: 'PLATE', id: 'sw3', x: 9, y: 12, group: 'obs1fSwitches', flag: FLAG_IDS.OBS_1F_SWITCHES_SOLVED, requiredCount: 3 },
      { type: 'BLOCK', id: 'blk1', x: 9, y: 13 },
    ],
    npcs: [],
    chests: [
      {
        id: 'CHEST_OBS1F_KEY',
        x: 17,
        y: 8,
        itemId: ITEM_IDS.OBSERVATORY_KEY,
        qty: 1,
        gold: 0,
      },
      {
        id: 'CHEST_OBS1F_LENS',
        x: 10,
        y: 8,
        itemId: ITEM_IDS.ASTRAL_LENS,
        qty: 1,
        gold: 0,
      },
      {
        id: 'CHEST_OBS1F_SECRET',
        x: 1,
        y: 5,
        itemId: ITEM_IDS.STARSTEEL_BLADE,
        qty: 1,
        gold: 80,
        bonusItemId: ITEM_IDS.ELIXIR,
      },
    ],
  },

  [MAP_IDS.SUNKEN_OBSERVATORY_2F]: {
    id: MAP_IDS.SUNKEN_OBSERVATORY_2F,
    name: 'Observatory Sanctum',
    music: MUSIC_IDS.DUNGEON,
    hasEncounters: true,
    encounterRate: 0.1,
    width: 20,
    height: 16,
    grid: [
      '####################',
      '#..................#',
      '#..######..######..#',
      '#.......#..#.......#',
      '#.......#BB#.......#',
      '#..##..........##..#',
      '#..##..........#C..#',
      '#..................#',
      '#..................#',
      '#..##..........##..#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#........,,........#',
      '#........,,........#',
      '########SS##########',
    ],
    warps: [
      { x: 8, y: 15, targetMap: MAP_IDS.SUNKEN_OBSERVATORY_1F, targetX: 9, targetY: 1, facing: 'DOWN' },
      { x: 9, y: 15, targetMap: MAP_IDS.SUNKEN_OBSERVATORY_1F, targetX: 9, targetY: 1, facing: 'DOWN' },
    ],
    barriers: [
      { x: 9, y: 4, flag: FLAG_IDS.OBS_2F_SEQUENCE_SOLVED },
      { x: 10, y: 4, flag: FLAG_IDS.OBS_2F_SEQUENCE_SOLVED },
    ],
    secretWalls: [
      { x: 16, y: 6, flag: FLAG_IDS.OBS_SECRET_WALL_2F, secretId: SECRET_IDS.SEC_SHADOW_AUTOMATON },
    ],
    puzzles: [
      { type: 'PEDESTAL', id: 'MOON', label: 'Moon Pedestal', x: 5, y: 7, flag: FLAG_IDS.OBS_2F_SEQUENCE_SOLVED },
      { type: 'PEDESTAL', id: 'SUN', label: 'Sun Pedestal', x: 9, y: 7, flag: FLAG_IDS.OBS_2F_SEQUENCE_SOLVED },
      { type: 'PEDESTAL', id: 'STAR', label: 'Star Pedestal', x: 13, y: 7, flag: FLAG_IDS.OBS_2F_SEQUENCE_SOLVED },
    ],
    npcs: [
      { id: 'TABLET_2F', name: 'Astral Tablet', x: 9, y: 10, sprite: 'SIGN', action: 'TABLET_2F' },
      { id: 'SPRING_2F', name: 'Astral Spring', x: 6, y: 5, sprite: 'SPRING', action: 'HEALING_SPRING' },
      { id: 'SAVE_2F', name: 'Save Crystal', x: 12, y: 5, sprite: 'CRYSTAL', action: 'SAVE' },
      {
        id: 'SECRET_BOSS_NPC',
        name: 'Shadow Automaton',
        x: 18,
        y: 6,
        sprite: 'AUTOMATON',
        action: 'BOSS_AUTOMATON',
        enemyId: ENEMY_IDS.SHADOW_AUTOMATON,
        hideIfFlag: FLAG_IDS.AUTOMATON_DEFEATED,
      },
      {
        id: 'FINAL_BOSS_NPC',
        name: 'Malakor',
        x: 9,
        y: 2,
        sprite: 'MALAKOR',
        action: 'BOSS_MALAKOR',
        enemyId: ENEMY_IDS.MALAKOR_THE_FALLEN,
        hideIfFlag: FLAG_IDS.MALAKOR_DEFEATED,
      },
    ],
    chests: [
      {
        id: 'CHEST_OBS2F_ELIXIR',
        x: 2,
        y: 11,
        itemId: ITEM_IDS.ELIXIR,
        qty: 1,
        gold: 50,
      },
    ],
  },
};
