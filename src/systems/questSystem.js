/**
 * Quest & Secrets Tracking System.
 * Inputs: gameState, questId, stage index, secretId.
 * Outputs: Updates quest status/stage & secrets list; emits QUEST_UPDATED / SECRET_FOUND.
 * Dependencies: ids.js, quests.js.
 */
import { EVENT_IDS, SFX_IDS } from '../data/ids.js';
import { QUESTS, SECRETS } from '../data/quests.js';

export class QuestSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  startOrAdvance(gameState, questId, stageIndex) {
    const def = QUESTS[questId];
    if (!def) return;
    const current = gameState.quests[questId] || { status: 'ACTIVE', stage: 0 };
    if (current.status === 'COMPLETED' && stageIndex <= current.stage) return;

    const maxStage = def.stages.length - 1;
    const nextStage = Math.max(current.stage, Math.min(stageIndex, maxStage));
    const status = nextStage >= maxStage ? 'COMPLETED' : 'ACTIVE';
    gameState.quests[questId] = { status, stage: nextStage };

    this.eventBus.emit(EVENT_IDS.QUEST_UPDATED, {
      questId,
      title: def.title,
      status,
      stage: nextStage,
    });
    this.eventBus.emit(EVENT_IDS.TOAST, {
      text: status === 'COMPLETED' ? `Quest Done: ${def.title}` : `Quest: ${def.title}`,
    });
  }

  discoverSecret(gameState, secretId) {
    if (!secretId || !SECRETS[secretId]) return false;
    if (gameState.secrets.includes(secretId)) return false;
    gameState.secrets.push(secretId);
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.STAR_CHIME });
    this.eventBus.emit(EVENT_IDS.SECRET_FOUND, { secretId, secret: SECRETS[secretId] });
    this.eventBus.emit(EVENT_IDS.TOAST, {
      text: `Secret Found: ${SECRETS[secretId].name}!`,
    });
    return true;
  }
}
