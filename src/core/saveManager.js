/**
 * Save Manager: 3-slot localStorage persistence + JSON export/import backup.
 * Inputs: Current gameState, slot index (0..2), or JSON string.
 * Outputs: Saved metadata, hydrated gameState, or JSON string.
 * Dependencies: ids.js, gameState.js.
 */
import { EVENT_IDS, SFX_IDS } from '../data/ids.js';
import { hydrateGameState } from './gameState.js';

const STORAGE_PREFIX = 'redstarfall_save_v1_slot_';
export const SAVE_SLOT_COUNT = 3;
export const SAVE_VERSION = 1;

export class SaveManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  _key(slot) {
    return `${STORAGE_PREFIX}${slot}`;
  }

  saveSlot(slot, gameState) {
    const payload = {
      saveVersion: SAVE_VERSION,
      savedAt: new Date().toISOString(),
      summary: {
        mapId: gameState.player.mapId,
        leaderName: gameState.party[0]?.name || 'Kael',
        leaderLevel: gameState.party[0]?.level || 1,
        partySize: gameState.party.length,
        secretsCount: gameState.secrets.length,
        playTimeSeconds: Math.floor(gameState.playTimeSeconds || 0),
      },
      state: gameState,
    };
    localStorage.setItem(this._key(slot), JSON.stringify(payload));
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.SAVE });
    this.eventBus.emit(EVENT_IDS.SAVE_COMPLETED, { slot });
    return payload.summary;
  }

  loadSlot(slot) {
    const raw = localStorage.getItem(this._key(slot));
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return hydrateGameState(parsed.state || parsed);
    } catch {
      return null;
    }
  }

  getSlotSummaries() {
    const slots = [];
    for (let i = 0; i < SAVE_SLOT_COUNT; i++) {
      const raw = localStorage.getItem(this._key(i));
      if (!raw) {
        slots.push({ slot: i, empty: true });
      } else {
        try {
          const parsed = JSON.parse(raw);
          slots.push({
            slot: i,
            empty: false,
            savedAt: parsed.savedAt,
            summary: parsed.summary,
          });
        } catch {
          slots.push({ slot: i, empty: true, corrupted: true });
        }
      }
    }
    return slots;
  }

  hasAnySave() {
    return this.getSlotSummaries().some((s) => !s.empty);
  }

  exportJson(gameState) {
    return JSON.stringify(
      {
        saveVersion: SAVE_VERSION,
        exportedAt: new Date().toISOString(),
        state: gameState,
      },
      null,
      2
    );
  }

  importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid JSON save payload');
    }
    const rawState = parsed.state || parsed;
    if (!rawState.player || !Array.isArray(rawState.party)) {
      throw new Error('Missing required player or party fields');
    }
    return hydrateGameState(rawState);
  }
}
