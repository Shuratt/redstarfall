/**
 * Cutscene & Animated Sequence Definitions.
 * Step types: MUSIC, SFX, FLASH, SHAKE, CAMERA, DIALOGUE, SCENE_ART, WAIT, BANNER.
 * Dependencies: ids.js.
 */
import { CUTSCENE_IDS, MUSIC_IDS, SFX_IDS } from './ids.js';

export const CUTSCENES = {
  [CUTSCENE_IDS.INTRO_STARFALL]: {
    id: CUTSCENE_IDS.INTRO_STARFALL,
    skippable: true,
    steps: [
      { type: 'MUSIC', musicId: MUSIC_IDS.DUNGEON },
      { type: 'SCENE_ART', art: 'STARFALL_SKY', duration: 2.2, caption: 'A crimson omen tore across the night sky...' },
      { type: 'SFX', sfxId: SFX_IDS.STAR_CHIME },
      { type: 'FLASH', color: '#ffffff' },
      { type: 'SHAKE', intensity: 4 },
      { type: 'WAIT', duration: 0.6 },
      { type: 'CAMERA', offsetY: -36, duration: 0 },
      { type: 'CAMERA', offsetY: 0, duration: 1.4 },
      { type: 'MUSIC', musicId: MUSIC_IDS.OVERWORLD },
      { type: 'DIALOGUE', lines: [
        'The fallen star struck the Sunken Observatory north of Starfall Village.',
        'Kael: "The earth is still trembling... I should speak with Elder Thorne."',
      ] },
    ],
  },

  [CUTSCENE_IDS.PUZZLE_UNSEAL]: {
    id: CUTSCENE_IDS.PUZZLE_UNSEAL,
    skippable: true,
    steps: [
      { type: 'SFX', sfxId: SFX_IDS.PUZZLE },
      { type: 'FLASH', color: '#ffffff' },
      { type: 'SHAKE', intensity: 3 },
      { type: 'WAIT', duration: 0.7 },
      { type: 'DIALOGUE', lines: [
        'Ancient runes flare across the stone! The sealed barrier dissolves into starlight.',
      ] },
    ],
  },

  [CUTSCENE_IDS.MALAKOR_CONFRONTATION]: {
    id: CUTSCENE_IDS.MALAKOR_CONFRONTATION,
    skippable: true,
    steps: [
      { type: 'MUSIC', musicId: MUSIC_IDS.BOSS },
      { type: 'CAMERA', offsetY: -24, duration: 1.0 },
      { type: 'SFX', sfxId: SFX_IDS.MAGIC },
      { type: 'FLASH', color: '#c92a2a' },
      { type: 'SHAKE', intensity: 3 },
      { type: 'DIALOGUE', lines: [
        'Malakor: "So, mortals dare ascend the Sunken Observatory?"',
        'Malakor: "The Crimson Star belongs to the void. Witness its fall!"',
      ] },
      { type: 'CAMERA', offsetY: 0, duration: 0.4 },
    ],
  },

  [CUTSCENE_IDS.ENDING_SEQUENCE]: {
    id: CUTSCENE_IDS.ENDING_SEQUENCE,
    skippable: true,
    steps: [
      { type: 'MUSIC', musicId: MUSIC_IDS.VICTORY },
      { type: 'FLASH', color: '#ffffff' },
      { type: 'SCENE_ART', art: 'STAR_PURIFIED', duration: 2.8, caption: 'The Crimson Star fractures into gentle golden light.' },
      { type: 'SCENE_ART', art: 'VILLAGE_PEACE', duration: 3.0, caption: 'Peace returns to Starfall Village and Ashen Woods.' },
      { type: 'SCENE_ART', art: 'CREDITS', duration: 4.0, caption: 'RED STARFALL — Thank you for playing!' },
    ],
  },
};
