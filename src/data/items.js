/**
 * Structured Item, Equipment, and Shop Catalog.
 * Dependencies: ids.js.
 */
import { ITEM_IDS } from './ids.js';

export const ITEMS = {
  // Consumables
  [ITEM_IDS.POTION]: {
    id: ITEM_IDS.POTION,
    name: 'Herb Potion',
    category: 'CONSUMABLE',
    price: 15,
    description: 'Restores 28 HP to one ally.',
    effect: { type: 'HEAL_HP', amount: 28 },
  },
  [ITEM_IDS.HI_POTION]: {
    id: ITEM_IDS.HI_POTION,
    name: 'Star Potion',
    category: 'CONSUMABLE',
    price: 45,
    description: 'Restores 75 HP to one ally.',
    effect: { type: 'HEAL_HP', amount: 75 },
  },
  [ITEM_IDS.ETHER]: {
    id: ITEM_IDS.ETHER,
    name: 'Astral Dew',
    category: 'CONSUMABLE',
    price: 30,
    description: 'Restores 16 MP to one ally.',
    effect: { type: 'HEAL_MP', amount: 16 },
  },
  [ITEM_IDS.ELIXIR]: {
    id: ITEM_IDS.ELIXIR,
    name: 'Crimson Elixir',
    category: 'CONSUMABLE',
    price: 140,
    description: 'Fully restores HP & MP of one ally.',
    effect: { type: 'FULL_RESTORE' },
  },

  // Key Items
  [ITEM_IDS.OBSERVATORY_KEY]: {
    id: ITEM_IDS.OBSERVATORY_KEY,
    name: 'Observatory Key',
    category: 'KEY',
    price: 0,
    description: 'Brass key unlocking the 1F sanctum door.',
  },
  [ITEM_IDS.ASTRAL_LENS]: {
    id: ITEM_IDS.ASTRAL_LENS,
    name: 'Astral Lens',
    category: 'KEY',
    price: 0,
    description: 'Lost telescope lens sought by the Village Scholar.',
  },
  [ITEM_IDS.STAR_SHARD]: {
    id: ITEM_IDS.STAR_SHARD,
    name: 'Crimson Star Shard',
    category: 'KEY',
    price: 0,
    description: 'A warm shard of the fallen star.',
  },

  // Weapons
  [ITEM_IDS.IRON_BLADE]: {
    id: ITEM_IDS.IRON_BLADE,
    name: 'Iron Blade',
    category: 'WEAPON',
    price: 40,
    description: 'Reliable steel sword. +5 ATK.',
    stats: { atk: 5 },
  },
  [ITEM_IDS.STARSTEEL_BLADE]: {
    id: ITEM_IDS.STARSTEEL_BLADE,
    name: 'Starsteel Blade',
    category: 'WEAPON',
    price: 160,
    description: 'Forged from meteor ore. +11 ATK, +4 MAG.',
    stats: { atk: 11, mag: 4 },
  },
  [ITEM_IDS.ASHEN_STAFF]: {
    id: ITEM_IDS.ASHEN_STAFF,
    name: 'Ashen Staff',
    category: 'WEAPON',
    price: 40,
    description: 'Carved ash focus. +2 ATK, +6 MAG.',
    stats: { atk: 2, mag: 6 },
  },
  [ITEM_IDS.ASTRAL_ROD]: {
    id: ITEM_IDS.ASTRAL_ROD,
    name: 'Astral Rod',
    category: 'WEAPON',
    price: 150,
    description: 'Resonates with starlight. +4 ATK, +12 MAG, +4 MP.',
    stats: { atk: 4, mag: 12, maxMp: 4 },
  },
  [ITEM_IDS.RUNIC_AXE]: {
    id: ITEM_IDS.RUNIC_AXE,
    name: 'Runic Axe',
    category: 'WEAPON',
    price: 55,
    description: 'Heavy dwarf axe. +6 ATK, +2 DEF.',
    stats: { atk: 6, def: 2 },
  },
  [ITEM_IDS.TITAN_HAMMER]: {
    id: ITEM_IDS.TITAN_HAMMER,
    name: 'Titan Hammer',
    category: 'WEAPON',
    price: 175,
    description: 'Crushing warhammer. +13 ATK, +4 DEF.',
    stats: { atk: 13, def: 4 },
  },

  // Armors
  [ITEM_IDS.LEATHER_TUNIC]: {
    id: ITEM_IDS.LEATHER_TUNIC,
    name: 'Leather Tunic',
    category: 'ARMOR',
    price: 35,
    description: 'Light traveler armor. +3 DEF, +2 SPD.',
    stats: { def: 3, spd: 2 },
  },
  [ITEM_IDS.STARWEAVE_ROBE]: {
    id: ITEM_IDS.STARWEAVE_ROBE,
    name: 'Starweave Robe',
    category: 'ARMOR',
    price: 50,
    description: 'Mystic cloth. +3 DEF, +4 MAG, +6 MP.',
    stats: { def: 3, mag: 4, maxMp: 6 },
  },
  [ITEM_IDS.IRON_PLATE]: {
    id: ITEM_IDS.IRON_PLATE,
    name: 'Iron Plate',
    category: 'ARMOR',
    price: 65,
    description: 'Sturdy plate. +7 DEF, +10 HP.',
    stats: { def: 7, maxHp: 10 },
  },
  [ITEM_IDS.ASTRAL_MAIL]: {
    id: ITEM_IDS.ASTRAL_MAIL,
    name: 'Astral Mail',
    category: 'ARMOR',
    price: 180,
    description: 'Enchanted starplate. +10 DEF, +4 MAG, +15 HP.',
    stats: { def: 10, mag: 4, maxHp: 15 },
  },

  // Accessories
  [ITEM_IDS.COPPER_RING]: {
    id: ITEM_IDS.COPPER_RING,
    name: 'Copper Ring',
    category: 'ACCESSORY',
    price: 25,
    description: 'Simple band. +2 ATK, +2 SPD.',
    stats: { atk: 2, spd: 2 },
  },
  [ITEM_IDS.SCHOLAR_CHARM]: {
    id: ITEM_IDS.SCHOLAR_CHARM,
    name: 'Scholar Charm',
    category: 'ACCESSORY',
    price: 60,
    description: 'Boosts arcane focus. +4 MAG, +6 MP.',
    stats: { mag: 4, maxMp: 6 },
  },
  [ITEM_IDS.GUARDIAN_CREST]: {
    id: ITEM_IDS.GUARDIAN_CREST,
    name: 'Guardian Crest',
    category: 'ACCESSORY',
    price: 65,
    description: 'Bulwark emblem. +4 DEF, +12 HP.',
    stats: { def: 4, maxHp: 12 },
  },
  [ITEM_IDS.SECRET_RING]: {
    id: ITEM_IDS.SECRET_RING,
    name: 'Shadowstep Ring',
    category: 'ACCESSORY',
    price: 0,
    description: 'Secret relic. +5 ATK, +6 SPD.',
    stats: { atk: 5, spd: 6 },
  },
  [ITEM_IDS.STARLIGHT_SIGIL]: {
    id: ITEM_IDS.STARLIGHT_SIGIL,
    name: 'Starlight Sigil',
    category: 'ACCESSORY',
    price: 0,
    description: 'Rare relic. +6 MAG, +6 DEF, +10 MP.',
    stats: { mag: 6, def: 6, maxMp: 10 },
  },
};

export const VILLAGE_SHOP_STOCK = [
  ITEM_IDS.POTION,
  ITEM_IDS.HI_POTION,
  ITEM_IDS.ETHER,
  ITEM_IDS.STARSTEEL_BLADE,
  ITEM_IDS.ASTRAL_ROD,
  ITEM_IDS.TITAN_HAMMER,
  ITEM_IDS.ASTRAL_MAIL,
  ITEM_IDS.SCHOLAR_CHARM,
  ITEM_IDS.GUARDIAN_CREST,
];
