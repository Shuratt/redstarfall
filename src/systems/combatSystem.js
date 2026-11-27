/**
 * Turn-Based 3v3 Combat System with Status Effects, Boss AI Patterns, Loot & EXP.
 * Inputs: gameState, encounter context ({ enemyIds, isBoss, onVictory }).
 * Outputs: Resolves turns, mutates party HP/MP/inventory/EXP, emits SFX & VFX.
 * Dependencies: ids.js, enemies.js, skills.js, items.js, partySystem.js.
 */
import { EVENT_IDS, MUSIC_IDS, SFX_IDS, STATE_IDS, STATUS_IDS } from '../data/ids.js';
import { ENEMIES } from '../data/enemies.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';

export class CombatSystem {
  constructor({ eventBus, stateMachine, partySystem }) {
    this.eventBus = eventBus;
    this.stateMachine = stateMachine;
    this.partySystem = partySystem;
    this.battle = null;
  }

  startBattle(gameState, context) {
    if (this._endTimer) {
      clearTimeout(this._endTimer);
      this._endTimer = null;
    }
    const enemies = (context.enemyIds || []).slice(0, 3).map((id, idx) => {
      const tpl = ENEMIES[id];
      return {
        uid: `E${idx}`,
        id: tpl.id,
        name: tpl.name,
        sprite: tpl.sprite,
        isBoss: Boolean(tpl.isBoss),
        hp: tpl.maxHp,
        maxHp: tpl.maxHp,
        atk: tpl.atk,
        def: tpl.def,
        spd: tpl.spd,
        exp: tpl.exp,
        gold: tpl.gold,
        drop: tpl.drop,
        ai: tpl.ai,
        turnCount: 0,
        charging: false,
        statuses: {},
      };
    });

    const allies = gameState.party.map((m, idx) => {
      const eff = this.partySystem.getEffectiveStats(m);
      return {
        uid: `A${idx}`,
        memberIndex: idx,
        ref: m,
        name: m.name,
        eff,
        statuses: {},
      };
    });

    this.battle = {
      isBoss: Boolean(context.isBoss),
      onVictory: context.onVictory || null,
      allies,
      enemies,
      phase: 'COMMAND', // COMMAND | EXECUTING | ENDED
      activeAllyIdx: 0,
      pendingCommands: [],
      turnQueue: [],
      logs: [context.isBoss ? `Boss Battle! ${enemies[0].name} appears!` : 'Enemies appeared!'],
      actionTimer: 0,
    };

    this._advanceToNextAliveAlly(0);
    this.eventBus.emit(EVENT_IDS.PLAY_MUSIC, {
      musicId: this.battle.isBoss ? MUSIC_IDS.BOSS : MUSIC_IDS.BATTLE,
    });
    this.eventBus.emit(EVENT_IDS.BATTLE_START, { isBoss: this.battle.isBoss });
  }

  _advanceToNextAliveAlly(startIdx) {
    let idx = startIdx;
    while (idx < this.battle.allies.length && this.battle.allies[idx].ref.hp <= 0) {
      idx++;
    }
    if (idx < this.battle.allies.length) {
      this.battle.activeAllyIdx = idx;
      this.battle.phase = 'COMMAND';
    } else {
      this._buildTurnQueue();
    }
  }

  submitAllyCommand(gameState, command) {
    if (!this.battle || this.battle.phase !== 'COMMAND') return;
    const ally = this.battle.allies[this.battle.activeAllyIdx];
    this.battle.pendingCommands.push({ actorType: 'ALLY', actor: ally, ...command });
    this._advanceToNextAliveAlly(this.battle.activeAllyIdx + 1);
  }

  undoLastCommand() {
    if (!this.battle || this.battle.phase !== 'COMMAND') return false;
    if (this.battle.pendingCommands.length === 0) return false;
    const last = this.battle.pendingCommands.pop();
    this.battle.activeAllyIdx = last.actor.memberIndex;
    return true;
  }

  _buildTurnQueue() {
    const entries = [...this.battle.pendingCommands];
    for (const enemy of this.battle.enemies) {
      if (enemy.hp > 0) {
        entries.push({ actorType: 'ENEMY', actor: enemy });
      }
    }
    entries.sort((a, b) => {
      const spdA = a.actorType === 'ALLY' ? a.actor.eff.spd : a.actor.spd;
      const spdB = b.actorType === 'ALLY' ? b.actor.eff.spd : b.actor.spd;
      return spdB - spdA + (Math.random() * 2 - 1);
    });
    this.battle.pendingCommands = [];
    this.battle.turnQueue = entries;
    this.battle.phase = 'EXECUTING';
    this.battle.actionTimer = 0.25;
  }

  update(dt, gameState) {
    if (!this.battle || this.battle.phase !== 'EXECUTING') return;
    this.battle.actionTimer -= dt;
    if (this.battle.actionTimer > 0) return;

    if (this.battle.turnQueue.length === 0) {
      this._endRound(gameState);
      return;
    }

    const step = this.battle.turnQueue.shift();
    if (step.actorType === 'ALLY') {
      if (step.actor.ref.hp > 0) {
        this._executeAllyTurn(gameState, step);
      }
    } else {
      if (step.actor.hp > 0) {
        this._executeEnemyTurn(step.actor);
      }
    }

    this.battle.actionTimer = 0.65;
    this._checkBattleEnd(gameState);
  }

  _executeAllyTurn(gameState, cmd) {
    const ally = cmd.actor;
    if (ally.statuses[STATUS_IDS.STUN]) {
      this._log(`${ally.name} is stunned and cannot move!`);
      return;
    }

    if (cmd.type === 'FLEE') {
      if (this.battle.isBoss) {
        this._log('Cannot flee from a Boss battle!');
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CANCEL });
        return;
      }
      if (Math.random() < 0.72) {
        this._log('Party escaped safely!');
        this.battle.phase = 'ENDED';
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CANCEL });
        this._finishAndReturn(gameState, false);
      } else {
        this._log('Could not escape!');
      }
      return;
    }

    if (cmd.type === 'DEFEND') {
      ally.statuses[STATUS_IDS.GUARD] = 1;
      ally.ref.mp = Math.min(ally.eff.maxMp, ally.ref.mp + 2);
      this._log(`${ally.name} defends! (+2 MP)`);
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CONFIRM });
      return;
    }

    if (cmd.type === 'ITEM') {
      const res = this.partySystem.useConsumable(gameState, cmd.itemId, cmd.targetIndex ?? ally.memberIndex);
      this._log(res.message);
      return;
    }

    if (cmd.type === 'ATTACK') {
      const target = this._resolveEnemyTarget(cmd.targetIndex);
      if (!target) return;
      const isCrit = Math.random() < 0.12 + ally.eff.spd * 0.005;
      const dmg = this._calcDamage(ally.eff.atk, target, 1.0, isCrit);
      this._damageEnemy(target, dmg, isCrit, `${ally.name} attacks ${target.name} for ${dmg}!`);
      return;
    }

    if (cmd.type === 'SKILL') {
      const skill = SKILLS[cmd.skillId];
      if (!skill) return;
      if (ally.ref.mp < skill.mpCost) {
        this._log(`${ally.name} lacks MP for ${skill.name}!`);
        return;
      }
      ally.ref.mp -= skill.mpCost;
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, {
        sfxId: skill.kind === 'HEAL' ? SFX_IDS.HEAL : skill.kind === 'MAGIC' ? SFX_IDS.MAGIC : SFX_IDS.HIT,
      });

      if (skill.target === 'SINGLE_ENEMY') {
        const target = this._resolveEnemyTarget(cmd.targetIndex);
        if (!target) return;
        if (skill.kind === 'DEBUFF') {
          target.statuses[skill.statusEffect.id] = skill.statusEffect.turns;
          this._log(`${ally.name} casts ${skill.name}! ${target.name} weakened!`);
        } else {
          const stat = skill.kind === 'MAGIC' ? ally.eff.mag : ally.eff.atk;
          const isCrit = Math.random() < 0.1 + (skill.critBonus || 0);
          const dmg = this._calcDamage(stat, target, skill.power, isCrit);
          this._damageEnemy(target, dmg, isCrit, `${ally.name} uses ${skill.name} on ${target.name} (${dmg})!`);
          if (skill.statusEffect && target.hp > 0 && Math.random() < skill.statusEffect.chance) {
            target.statuses[skill.statusEffect.id] = skill.statusEffect.turns;
            this._log(`${target.name} is afflicted with ${skill.statusEffect.id}!`);
          }
        }
      } else if (skill.target === 'ALL_ENEMIES') {
        const stat = skill.kind === 'MAGIC' ? ally.eff.mag : (ally.eff.atk + ally.eff.mag) * 0.65;
        this._log(`${ally.name} unleashes ${skill.name}!`);
        for (const enemy of this.battle.enemies) {
          if (enemy.hp <= 0) continue;
          const dmg = this._calcDamage(stat, enemy, skill.power, false);
          this._damageEnemy(enemy, dmg, false, null);
        }
      } else if (skill.target === 'SINGLE_ALLY') {
        const target = this.battle.allies[cmd.targetIndex ?? ally.memberIndex] || ally;
        const healAmt = Math.max(10, Math.floor(ally.eff.mag * skill.power + 6));
        target.ref.hp = Math.min(target.eff.maxHp, target.ref.hp + healAmt);
        this._log(`${ally.name} heals ${target.name} for ${healAmt} HP!`);
        this.eventBus.emit(EVENT_IDS.VFX_TRIGGER, { type: 'HEAL', targetUid: target.uid, value: `+${healAmt}` });
      } else if (skill.target === 'ALL_ALLIES') {
        for (const a of this.battle.allies) {
          if (a.ref.hp > 0) a.statuses[skill.statusEffect.id] = skill.statusEffect.turns;
        }
        this._log(`${ally.name} casts ${skill.name}! Party DEF up!`);
      } else if (skill.target === 'SELF') {
        ally.statuses[skill.statusEffect.id] = skill.statusEffect.turns;
        this._log(`${ally.name} uses ${skill.name}!`);
      }
    }
  }

  _executeEnemyTurn(enemy) {
    if (enemy.statuses[STATUS_IDS.STUN]) {
      this._log(`${enemy.name} is stunned!`);
      return;
    }
    enemy.turnCount += 1;

    // Boss AI: Malakor
    if (enemy.ai === 'BOSS_MALAKOR') {
      if (enemy.charging) {
        enemy.charging = false;
        this._log(`Malakor unleashes CRIMSON STARFALL!`);
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CRIT });
        this.eventBus.emit(EVENT_IDS.VFX_TRIGGER, { type: 'SHAKE', intensity: 5 });
        for (const ally of this.battle.allies) {
          if (ally.ref.hp <= 0) continue;
          const dmg = this._calcEnemyDamage(enemy, ally, 1.35);
          this._damageAlly(ally, dmg);
        }
        return;
      }
      if (enemy.turnCount % 3 === 0) {
        enemy.charging = true;
        this._log(`Malakor gathers Crimson Starlight! Brace yourselves!`);
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.MAGIC });
        return;
      }
    }

    // Boss AI: Shadow Automaton
    if (enemy.ai === 'BOSS_AUTOMATON' && enemy.turnCount % 3 === 0) {
      enemy.statuses[STATUS_IDS.SHIELD] = 2;
      this._log(`Shadow Automaton activates Runic Shield!`);
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.MAGIC });
      return;
    }

    const aliveAllies = this.battle.allies.filter((a) => a.ref.hp > 0);
    if (aliveAllies.length === 0) return;
    // Prefer guarding/taunting ally if present
    const guarding = aliveAllies.find((a) => a.statuses[STATUS_IDS.GUARD]);
    const target =
      guarding && Math.random() < 0.65
        ? guarding
        : aliveAllies[Math.floor(Math.random() * aliveAllies.length)];

    const power = enemy.ai === 'HEAVY' ? 1.2 : 1.0;
    const dmg = this._calcEnemyDamage(enemy, target, power);
    this._damageAlly(target, dmg, `${enemy.name} strikes ${target.name} for ${dmg}!`);
  }

  _calcDamage(stat, target, power, isCrit) {
    let def = target.def;
    if (target.statuses[STATUS_IDS.WEAKEN]) def = Math.floor(def * 0.75);
    if (target.statuses[STATUS_IDS.SHIELD]) def = Math.floor(def * 1.4);
    const base = Math.max(2, stat * power - def * 0.45);
    const variance = 0.9 + Math.random() * 0.2;
    return Math.max(1, Math.floor(base * variance * (isCrit ? 1.55 : 1)));
  }

  _calcEnemyDamage(enemy, ally, power) {
    let atk = enemy.atk;
    if (enemy.statuses[STATUS_IDS.WEAKEN]) atk = Math.floor(atk * 0.75);
    let def = ally.eff.def;
    if (ally.statuses[STATUS_IDS.SHIELD]) def = Math.floor(def * 1.4);
    let dmg = Math.max(1, Math.floor((atk * power - def * 0.5) * (0.9 + Math.random() * 0.2)));
    if (ally.statuses[STATUS_IDS.GUARD]) dmg = Math.max(1, Math.floor(dmg * 0.5));
    return dmg;
  }

  _damageEnemy(enemy, dmg, isCrit, logMsg) {
    enemy.hp = Math.max(0, enemy.hp - dmg);
    if (logMsg) this._log(isCrit ? `CRIT! ${logMsg}` : logMsg);
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: isCrit ? SFX_IDS.CRIT : SFX_IDS.HIT });
    this.eventBus.emit(EVENT_IDS.VFX_TRIGGER, {
      type: 'HIT_ENEMY',
      targetUid: enemy.uid,
      value: `-${dmg}`,
      isCrit,
    });
    if (isCrit) {
      this.eventBus.emit(EVENT_IDS.VFX_TRIGGER, { type: 'SHAKE', intensity: 3 });
    }
  }

  _damageAlly(ally, dmg, logMsg = null) {
    ally.ref.hp = Math.max(0, ally.ref.hp - dmg);
    if (logMsg) this._log(logMsg);
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.HIT });
    this.eventBus.emit(EVENT_IDS.VFX_TRIGGER, { type: 'SHAKE', intensity: 2 });
    this.eventBus.emit(EVENT_IDS.VFX_TRIGGER, { type: 'HIT_ALLY', targetUid: ally.uid, value: `-${dmg}` });
  }

  _resolveEnemyTarget(idx) {
    const chosen = this.battle.enemies[idx];
    if (chosen && chosen.hp > 0) return chosen;
    return this.battle.enemies.find((e) => e.hp > 0) || null;
  }

  _endRound(gameState) {
    // Tick statuses (BURN) & decrement durations
    for (const enemy of this.battle.enemies) {
      if (enemy.hp <= 0) continue;
      if (enemy.statuses[STATUS_IDS.BURN]) {
        const burnDmg = Math.max(3, Math.floor(enemy.maxHp * 0.08));
        enemy.hp = Math.max(0, enemy.hp - burnDmg);
        this._log(`${enemy.name} takes ${burnDmg} Burn damage!`);
      }
      this._tickStatuses(enemy.statuses);
    }
    for (const ally of this.battle.allies) {
      this._tickStatuses(ally.statuses);
    }

    if (this._checkBattleEnd(gameState)) return;
    this._advanceToNextAliveAlly(0);
  }

  _tickStatuses(statuses) {
    for (const key of Object.keys(statuses)) {
      statuses[key] -= 1;
      if (statuses[key] <= 0) delete statuses[key];
    }
  }

  _checkBattleEnd(gameState) {
    if (!this.battle || this.battle.phase === 'ENDED') return true;
    const anyEnemyAlive = this.battle.enemies.some((e) => e.hp > 0);
    const anyAllyAlive = this.battle.allies.some((a) => a.ref.hp > 0);

    if (!anyEnemyAlive) {
      this.battle.phase = 'ENDED';
      const totalExp = this.battle.enemies.reduce((s, e) => s + e.exp, 0);
      const totalGold = this.battle.enemies.reduce((s, e) => s + e.gold, 0);
      gameState.gold += totalGold;
      const drops = [];
      for (const e of this.battle.enemies) {
        if (e.drop && Math.random() <= e.drop.chance) {
          this.partySystem.addItem(gameState, e.drop.itemId, 1);
          drops.push(ITEMS[e.drop.itemId]?.name || e.drop.itemId);
        }
      }
      const levelUps = this.partySystem.grantExp(gameState, totalExp);
      this._log(`Victory! +${totalExp} EXP, +${totalGold} Gold!`);
      if (drops.length > 0) this._log(`Found: ${drops.join(', ')}!`);
      for (const lu of levelUps) {
        this._log(`${lu.name} reached Lv.${lu.level}!`);
      }

      this._endTimer = setTimeout(() => {
        this._endTimer = null;
        if (this.stateMachine.current === STATE_IDS.BATTLE) {
          this._finishAndReturn(gameState, true);
        }
      }, 1100);
      return true;
    }

    if (!anyAllyAlive) {
      this.battle.phase = 'ENDED';
      this._log('The party has fallen...');
      this._endTimer = setTimeout(() => {
        this._endTimer = null;
        this.battle = null;
        if (this.stateMachine.current === STATE_IDS.BATTLE) {
          this.stateMachine.transition(STATE_IDS.GAME_OVER);
        }
      }, 1000);
      return true;
    }

    return false;
  }

  _finishAndReturn(gameState, won) {
    const onVictory = this.battle?.onVictory;
    this.battle = null;
    this.eventBus.emit(EVENT_IDS.BATTLE_END, { won });
    if (won && onVictory) {
      onVictory();
      if (this.stateMachine.current !== STATE_IDS.BATTLE) return;
    }
    this.stateMachine.transition(STATE_IDS.EXPLORE);
  }

  _log(msg) {
    if (!this.battle) return;
    this.battle.logs.push(msg);
    if (this.battle.logs.length > 4) {
      this.battle.logs.shift();
    }
  }
}
