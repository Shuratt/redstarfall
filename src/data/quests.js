/**
 * Main Quests, Side Quests, and Secrets Registry.
 * Dependencies: ids.js.
 */
import { QUEST_IDS, SECRET_IDS } from './ids.js';

export const QUESTS = {
  [QUEST_IDS.Q_MAIN_STARFALL]: {
    id: QUEST_IDS.Q_MAIN_STARFALL,
    title: 'The Crimson Starfall',
    type: 'MAIN',
    stages: [
      'Speak with Elder Thorne in Starfall Village.',
      'Travel north through Ashen Woods to the Sunken Observatory.',
      'Unseal the Observatory Sanctum and defeat Malakor.',
      'The Crimson Star is purified! Starfall Village is safe.',
    ],
  },
  [QUEST_IDS.Q_SIDE_WATCHTOWER]: {
    id: QUEST_IDS.Q_SIDE_WATCHTOWER,
    title: 'Watchtower Ambush',
    type: 'SIDE',
    stages: [
      'A dwarf warrior needs help at the Ashen Woods watchtower.',
      'Defeat the Goblin raiders threatening Bram.',
      'Bram joined the party and the watchtower is secure!',
    ],
  },
  [QUEST_IDS.Q_SIDE_LOST_LENS]: {
    id: QUEST_IDS.Q_SIDE_LOST_LENS,
    title: 'The Lost Astral Lens',
    type: 'SIDE',
    stages: [
      'Scholar Mira in Starfall Village lost her Astral Lens.',
      'Search Sunken Observatory 1F for the Astral Lens.',
      'Return the Astral Lens to Scholar Mira in the village.',
    ],
  },
};

export const SECRETS = {
  [SECRET_IDS.SEC_VILLAGE_GROVE]: {
    id: SECRET_IDS.SEC_VILLAGE_GROVE,
    name: 'Hidden Village Grove',
    hint: 'A narrow gap between the eastern trees of Starfall Village.',
  },
  [SECRET_IDS.SEC_WOODS_CLEARING]: {
    id: SECRET_IDS.SEC_WOODS_CLEARING,
    name: 'Shadowstep Clearing',
    hint: 'Illusory trees in southeast Ashen Woods hide a relic.',
  },
  [SECRET_IDS.SEC_OBSERVATORY_VAULT]: {
    id: SECRET_IDS.SEC_OBSERVATORY_VAULT,
    name: 'Starsteel Vault',
    hint: 'A cracked wall on the west side of Observatory 1F.',
  },
  [SECRET_IDS.SEC_SHADOW_AUTOMATON]: {
    id: SECRET_IDS.SEC_SHADOW_AUTOMATON,
    name: 'Forgotten Automaton',
    hint: 'A sealed chamber behind a cracked eastern wall on Observatory 2F.',
  },
};
