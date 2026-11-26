/**
 * Party, Equipment, Progression, Inventory & Shop System.
 * Inputs: gameState, character/item IDs.
 * Outputs: Mutates party/inventory/gold and emits PARTY_CHANGED / ITEM_GAINED / SFX.
 * Dependencies: ids.js, characters.js, items.js, gameState.js.
 */
import { EVENT_IDS, MAX_PARTY_SIZE, SFX_IDS } from '../data/ids.js';
import { CHARACTER_TEMPLATES } from '../data/characters.js';
import { ITEMS } from '../data/items.js';
import { createCharacterInstance } from '../core/gameState.js';

export class PartySystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  getEffectiveStats(member) {
    const stats = { ...member.baseStats };
    for (const slot of ['weapon', 'armor', 'accessory']) {
      const itemId = member.equipment?.[slot];
      if (!itemId) continue;
      const item = ITEMS[itemId];
      if (item?.stats) {
        for (const [k, v] of Object.entries(item.stats)) {
          stats[k] = (stats[k] || 0) + v;
        }
      }
    }
    return stats;
  }

  recruitMember(gameState, charId) {
    if (gameState.party.length >= MAX_PARTY_SIZE) return false;
    if (gameState.party.some((m) => m.id === charId)) return false;
    const member = createCharacterInstance(charId);
    // Match leader level minus 1 (at least 1) so recruits are immediately useful
    const targetLevel = Math.max(1, (gameState.party[0]?.level || 1) - 1);
    for (let lv = 1; lv < targetLevel; lv++) {
      this._applyLevelUp(member, false);
    }
    gameState.party.push(member);
    this.eventBus.emit(EVENT_IDS.PARTY_CHANGED, { party: gameState.party });
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.LEVEL_UP });
    return true;
  }

  healPartyFull(gameState) {
    for (const member of gameState.party) {
      const eff = this.getEffectiveStats(member);
      member.hp = eff.maxHp;
      member.mp = eff.maxMp;
    }
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.HEAL });
    this.eventBus.emit(EVENT_IDS.PARTY_CHANGED, { party: gameState.party });
  }

  addItem(gameState, itemId, qty = 1) {
    if (!ITEMS[itemId]) return;
    const existing = gameState.inventory.find((entry) => entry.itemId === itemId);
    if (existing) {
      existing.qty += qty;
    } else {
      gameState.inventory.push({ itemId, qty });
    }
    this.eventBus.emit(EVENT_IDS.ITEM_GAINED, { itemId, qty });
  }

  removeItem(gameState, itemId, qty = 1) {
    const idx = gameState.inventory.findIndex((entry) => entry.itemId === itemId);
    if (idx === -1) return false;
    if (gameState.inventory[idx].qty < qty) return false;
    gameState.inventory[idx].qty -= qty;
    if (gameState.inventory[idx].qty <= 0) {
      gameState.inventory.splice(idx, 1);
    }
    return true;
  }

  hasItem(gameState, itemId) {
    return gameState.inventory.some((entry) => entry.itemId === itemId && entry.qty > 0);
  }

  equipItem(gameState, memberIndex, itemId) {
    const member = gameState.party[memberIndex];
    const item = ITEMS[itemId];
    if (!member || !item) return false;
    const slotMap = { WEAPON: 'weapon', ARMOR: 'armor', ACCESSORY: 'accessory' };
    const slot = slotMap[item.category];
    if (!slot) return false;

    if (!this.removeItem(gameState, itemId, 1)) return false;
    const prevItemId = member.equipment[slot];
    if (prevItemId) {
      this.addItem(gameState, prevItemId, 1);
    }
    member.equipment[slot] = itemId;
    const eff = this.getEffectiveStats(member);
    member.hp = Math.min(member.hp, eff.maxHp);
    member.mp = Math.min(member.mp, eff.maxMp);
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CONFIRM });
    this.eventBus.emit(EVENT_IDS.PARTY_CHANGED, { party: gameState.party });
    return true;
  }

  useConsumable(gameState, itemId, targetIndex) {
    const item = ITEMS[itemId];
    const member = gameState.party[targetIndex];
    if (!item || item.category !== 'CONSUMABLE' || !member) return { ok: false, message: 'Cannot use.' };
    if (!this.hasItem(gameState, itemId)) return { ok: false, message: 'Out of stock.' };

    const eff = this.getEffectiveStats(member);
    if (member.hp <= 0) {
      return { ok: false, message: `${member.name} is fallen!` };
    }
    if (item.effect.type === 'HEAL_HP') {
      if (member.hp >= eff.maxHp) return { ok: false, message: 'HP is already full.' };
      member.hp = Math.min(eff.maxHp, member.hp + item.effect.amount);
    } else if (item.effect.type === 'HEAL_MP') {
      if (member.mp >= eff.maxMp) return { ok: false, message: 'MP is already full.' };
      member.mp = Math.min(eff.maxMp, member.mp + item.effect.amount);
    } else if (item.effect.type === 'FULL_RESTORE') {
      member.hp = eff.maxHp;
      member.mp = eff.maxMp;
    }

    this.removeItem(gameState, itemId, 1);
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.HEAL });
    this.eventBus.emit(EVENT_IDS.PARTY_CHANGED, { party: gameState.party });
    return { ok: true, message: `Used ${item.name} on ${member.name}!` };
  }

  buyItem(gameState, itemId) {
    const item = ITEMS[itemId];
    if (!item || item.price <= 0) return { ok: false, message: 'Not for sale.' };
    if (gameState.gold < item.price) {
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CANCEL });
      return { ok: false, message: 'Not enough Gold!' };
    }
    gameState.gold -= item.price;
    this.addItem(gameState, itemId, 1);
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CONFIRM });
    return { ok: true, message: `Bought ${item.name}!` };
  }

  grantExp(gameState, amount) {
    const levelUps = [];
    for (const member of gameState.party) {
      if (member.hp <= 0) {
        member.hp = 1; // Revive with 1 HP after battle victory
      }
      member.exp += amount;
      while (member.exp >= member.nextExp) {
        member.exp -= member.nextExp;
        const unlocked = this._applyLevelUp(member, true);
        levelUps.push({ name: member.name, level: member.level, unlocked });
      }
    }
    if (levelUps.length > 0) {
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.LEVEL_UP });
    }
    return levelUps;
  }

  _applyLevelUp(member, fullHeal = true) {
    const tpl = CHARACTER_TEMPLATES[member.id];
    member.level += 1;
    member.nextExp = Math.floor(member.nextExp * 1.45 + 15);
    if (tpl?.growth) {
      for (const [stat, inc] of Object.entries(tpl.growth)) {
        member.baseStats[stat] = (member.baseStats[stat] || 0) + inc;
      }
    }
    let unlocked = null;
    const newSkill = tpl?.unlockSkills?.[member.level];
    if (newSkill && !member.skills.includes(newSkill)) {
      member.skills.push(newSkill);
      unlocked = newSkill;
    }
    if (fullHeal) {
      const eff = this.getEffectiveStats(member);
      member.hp = eff.maxHp;
      member.mp = eff.maxMp;
    }
    return unlocked;
  }
}
