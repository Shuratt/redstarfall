/**
 * Playable Character Templates, Races, Classes, and Level Growth Curves.
 * Dependencies: ids.js.
 */
import { CHAR_IDS, ITEM_IDS, SKILL_IDS } from './ids.js';

export const CHARACTER_TEMPLATES = {
  [CHAR_IDS.KAEL]: {
    id: CHAR_IDS.KAEL,
    name: 'Kael',
    race: 'Human',
    className: 'Starblade',
    roleDesc: 'Balanced physical & astral striker',
    baseStats: { maxHp: 46, maxMp: 16, atk: 12, def: 8, mag: 9, spd: 11 },
    growth: { maxHp: 9, maxMp: 3, atk: 3, def: 2, mag: 2, spd: 2 },
    startingEquipment: {
      weapon: ITEM_IDS.IRON_BLADE,
      armor: ITEM_IDS.LEATHER_TUNIC,
      accessory: ITEM_IDS.COPPER_RING,
    },
    startingSkills: [SKILL_IDS.STAR_SLASH, SKILL_IDS.POWER_CLEAVE],
    unlockSkills: { 3: SKILL_IDS.ASTRAL_EDGE },
  },
  [CHAR_IDS.LYRA]: {
    id: CHAR_IDS.LYRA,
    name: 'Lyra',
    race: 'Astral Elf',
    className: 'Starweaver',
    roleDesc: 'Elemental mage & party healer',
    baseStats: { maxHp: 34, maxMp: 28, atk: 6, def: 6, mag: 15, spd: 13 },
    growth: { maxHp: 6, maxMp: 6, atk: 1, def: 1, mag: 4, spd: 3 },
    startingEquipment: {
      weapon: ITEM_IDS.ASHEN_STAFF,
      armor: ITEM_IDS.STARWEAVE_ROBE,
      accessory: ITEM_IDS.SCHOLAR_CHARM,
    },
    startingSkills: [SKILL_IDS.STARFIRE, SKILL_IDS.MEND, SKILL_IDS.WEAKEN],
    unlockSkills: { 3: SKILL_IDS.ASTRAL_NOVA },
  },
  [CHAR_IDS.BRAM]: {
    id: CHAR_IDS.BRAM,
    name: 'Bram',
    race: 'Ironkin Dwarf',
    className: 'Runic Bulwark',
    roleDesc: 'Armored tank & protective vanguard',
    baseStats: { maxHp: 62, maxMp: 14, atk: 11, def: 13, mag: 5, spd: 7 },
    growth: { maxHp: 13, maxMp: 2, atk: 3, def: 4, mag: 1, spd: 1 },
    startingEquipment: {
      weapon: ITEM_IDS.RUNIC_AXE,
      armor: ITEM_IDS.IRON_PLATE,
      accessory: ITEM_IDS.GUARDIAN_CREST,
    },
    startingSkills: [SKILL_IDS.SHIELD_BASH, SKILL_IDS.IRON_WARD, SKILL_IDS.TAUNT_ROAR],
    unlockSkills: { 4: SKILL_IDS.RUNIC_SMASH },
  },
};
