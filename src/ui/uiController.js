/**
 * UI Controller: Manages DOM Overlays (Title, Dialogue, Battle Commands, Menus, Shop, Save).
 * Dependencies: ids.js, items.js, skills.js, quests.js.
 */
import { EVENT_IDS, MUSIC_IDS, SFX_IDS, STATE_IDS } from '../data/ids.js';
import { ITEMS, VILLAGE_SHOP_STOCK } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { QUESTS, SECRETS } from '../data/quests.js';
import { PALETTES, PALETTE_ORDER } from './palette.js';

export class UIController {
  constructor({ eventBus, stateMachine, partySystem, saveManager, audioEngine, getGameState, setGameState }) {
    this.eventBus = eventBus;
    this.stateMachine = stateMachine;
    this.partySystem = partySystem;
    this.saveManager = saveManager;
    this.audioEngine = audioEngine;
    this.getGameState = getGameState;
    this.setGameState = setGameState;

    this.paletteIndex = 0;
    this.dialogueQueue = [];
    this.dialogueOnDone = null;
    this.battleSubMode = 'ROOT'; // ROOT | SKILL | ITEM | TARGET_ENEMY | TARGET_ALLY
    this.pendingSkillOrItem = null;
    this.activeMenuTab = 'PARTY';
    this.selectedMemberIdx = 0;
    this.saveMode = 'SAVE'; // SAVE | LOAD

    this.els = {
      overlay: document.getElementById('ui-overlay'),
      toast: document.getElementById('toast-banner'),
      paletteBtn: document.getElementById('btn-palette'),
      muteBtn: document.getElementById('btn-mute'),
      volSlider: document.getElementById('vol-slider'),
    };

    this._bindGlobalControls();
    this._subscribeEvents();
  }

  getPalette() {
    return PALETTES[PALETTE_ORDER[this.paletteIndex]];
  }

  _bindGlobalControls() {
    this.els.paletteBtn?.addEventListener('click', () => {
      this.paletteIndex = (this.paletteIndex + 1) % PALETTE_ORDER.length;
      const pal = this.getPalette();
      this.els.paletteBtn.textContent = `Palette: ${pal.name}`;
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CURSOR });
    });

    if (this.els.muteBtn) {
      this.els.muteBtn.textContent = this.audioEngine.muted ? 'Audio: OFF' : 'Audio: ON';
    }
    if (this.els.volSlider) {
      this.els.volSlider.value = String(Math.round(this.audioEngine.volume * 100));
    }

    this.els.muteBtn?.addEventListener('click', () => {
      this.audioEngine.unlock();
      const muted = this.audioEngine.toggleMute();
      this.els.muteBtn.textContent = muted ? 'Audio: OFF' : 'Audio: ON';
    });

    this.els.volSlider?.addEventListener('input', (e) => {
      this.audioEngine.unlock();
      this.audioEngine.setVolume(Number(e.target.value) / 100);
    });
  }

  _subscribeEvents() {
    this.eventBus.on(EVENT_IDS.TOAST, ({ text }) => this.showToast(text));
    this.eventBus.on(EVENT_IDS.STATE_CHANGED, ({ to }) => {
      this.battleSubMode = 'ROOT';
      this.renderOverlay(to);
    });
  }

  showToast(text) {
    if (!this.els.toast) return;
    this.els.toast.textContent = text;
    this.els.toast.classList.add('visible');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.els.toast.classList.remove('visible');
    }, 2400);
  }

  showDialogue(lines, onDone = null) {
    this.dialogueQueue = [...lines];
    this.dialogueOnDone = onDone;
    this.stateMachine.transition(STATE_IDS.DIALOGUE);
  }

  advanceDialogue() {
    if (this.dialogueQueue.length > 0) {
      this.dialogueQueue.shift();
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CURSOR });
    }
    if (this.dialogueQueue.length === 0) {
      const cb = this.dialogueOnDone;
      this.dialogueOnDone = null;
      this.stateMachine.transition(STATE_IDS.EXPLORE);
      if (cb) cb();
    } else {
      this.renderOverlay(STATE_IDS.DIALOGUE);
    }
  }

  openSaveMenu() {
    this.activeMenuTab = 'SAVE';
    this.saveMode = 'SAVE';
    this.stateMachine.transition(STATE_IDS.MENU);
  }

  renderOverlay(state, combatSystem = null) {
    const el = this.els.overlay;
    if (!el) return;
    el.innerHTML = '';
    el.className = 'ui-overlay';

    if (state === STATE_IDS.BOOT || state === STATE_IDS.EXPLORE || state === STATE_IDS.CUTSCENE) {
      el.classList.add('hidden');
      return;
    }

    if (state === STATE_IDS.TITLE) {
      this._renderTitle(el);
    } else if (state === STATE_IDS.DIALOGUE) {
      this._renderDialogue(el);
    } else if (state === STATE_IDS.BATTLE && combatSystem?.battle) {
      this._renderBattleHud(el, combatSystem);
    } else if (state === STATE_IDS.MENU) {
      this._renderPauseMenu(el);
    } else if (state === STATE_IDS.SHOP) {
      this._renderShop(el);
    } else if (state === STATE_IDS.GAME_OVER) {
      this._renderEndScreen(el, false);
    } else if (state === STATE_IDS.VICTORY) {
      this._renderEndScreen(el, true);
    }
  }

  _renderTitle(el) {
    const hasSave = this.saveManager.hasAnySave();
    el.innerHTML = `
      <div class="gb-panel title-screen">
        <div class="title-star">★</div>
        <h1>RED STARFALL</h1>
        <p class="subtitle">CLASSIC FANTASY RPG</p>
        <div class="btn-col">
          <button class="gb-btn primary" id="btn-new-game">NEW GAME</button>
          <button class="gb-btn" id="btn-continue" ${hasSave ? '' : 'disabled'}>LOAD SAVE</button>
          <button class="gb-btn" id="btn-import-title">IMPORT JSON</button>
        </div>
        <p class="controls-hint">Move: Arrows/WASD · Act: Z/Enter · Back: X/Esc · Menu: M</p>
      </div>
    `;

    el.querySelector('#btn-new-game')?.addEventListener('click', () => {
      this.audioEngine.unlock();
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CONFIRM });
      this.startNewGame();
    });

    el.querySelector('#btn-continue')?.addEventListener('click', () => {
      this.audioEngine.unlock();
      this.saveMode = 'LOAD';
      this.activeMenuTab = 'SAVE';
      this.stateMachine.transition(STATE_IDS.MENU);
    });

    el.querySelector('#btn-import-title')?.addEventListener('click', () => {
      this._promptImportJson();
    });
  }

  _renderDialogue(el) {
    const line = this.dialogueQueue[0] || '';
    el.innerHTML = `
      <div class="gb-panel dialogue-box" id="dialogue-click">
        <p>${line}</p>
        <span class="next-arrow">▼</span>
      </div>
    `;
    el.querySelector('#dialogue-click')?.addEventListener('click', () => this.advanceDialogue());
  }

  _renderBattleHud(el, combatSystem) {
    const battle = combatSystem.battle;
    if (!battle) return;
    const gs = this.getGameState();

    const partyHtml = battle.allies
      .map((a, idx) => {
        const active = battle.phase === 'COMMAND' && idx === battle.activeAllyIdx ? 'active-ally' : '';
        return `
          <div class="ally-card ${active}">
            <div class="ally-name">${a.name}</div>
            <div>HP ${a.ref.hp}/${a.eff.maxHp}</div>
            <div>MP ${a.ref.mp}/${a.eff.maxMp}</div>
          </div>
        `;
      })
      .join('');

    let actionsHtml = '';
    if (battle.phase === 'COMMAND') {
      const ally = battle.allies[battle.activeAllyIdx];
      if (this.battleSubMode === 'ROOT') {
        actionsHtml = `
          <div class="battle-prompt">${ally.name}'s Turn:</div>
          <div class="cmd-grid">
            <button class="gb-btn" data-cmd="ATTACK">Attack</button>
            <button class="gb-btn" data-cmd="SKILL">Skill</button>
            <button class="gb-btn" data-cmd="ITEM">Item</button>
            <button class="gb-btn" data-cmd="DEFEND">Defend</button>
            <button class="gb-btn" data-cmd="FLEE" ${battle.isBoss ? 'disabled' : ''}>Flee</button>
            ${battle.pendingCommands.length > 0 ? '<button class="gb-btn" data-cmd="UNDO">Undo</button>' : ''}
          </div>
        `;
      } else if (this.battleSubMode === 'SKILL') {
        const skillsBtns = ally.ref.skills
          .map((sid) => {
            const sk = SKILLS[sid];
            const canAfford = ally.ref.mp >= sk.mpCost;
            return `<button class="gb-btn" data-skill="${sid}" ${canAfford ? '' : 'disabled'}>${sk.name} (${sk.mpCost}MP)</button>`;
          })
          .join('');
        actionsHtml = `
          <div class="battle-prompt">${ally.name} - Skills:</div>
          <div class="cmd-grid">${skillsBtns}<button class="gb-btn" data-cmd="BACK">Back</button></div>
        `;
      } else if (this.battleSubMode === 'ITEM') {
        const consumables = gs.inventory.filter((i) => ITEMS[i.itemId]?.category === 'CONSUMABLE');
        const itemBtns =
          consumables.length > 0
            ? consumables
                .map((i) => `<button class="gb-btn" data-item="${i.itemId}">${ITEMS[i.itemId].name} x${i.qty}</button>`)
                .join('')
            : '<span class="muted">No items</span>';
        actionsHtml = `
          <div class="battle-prompt">Use Item:</div>
          <div class="cmd-grid">${itemBtns}<button class="gb-btn" data-cmd="BACK">Back</button></div>
        `;
      } else if (this.battleSubMode === 'TARGET_ENEMY') {
        const btns = battle.enemies
          .map((e, idx) =>
            e.hp > 0 ? `<button class="gb-btn" data-target-enemy="${idx}">${e.name} (${e.hp}HP)</button>` : ''
          )
          .join('');
        actionsHtml = `
          <div class="battle-prompt">Select Target:</div>
          <div class="cmd-grid">${btns}<button class="gb-btn" data-cmd="BACK">Back</button></div>
        `;
      } else if (this.battleSubMode === 'TARGET_ALLY') {
        const btns = battle.allies
          .map((a, idx) =>
            a.ref.hp > 0 ? `<button class="gb-btn" data-target-ally="${idx}">${a.name} (${a.ref.hp}HP)</button>` : ''
          )
          .join('');
        actionsHtml = `
          <div class="battle-prompt">Select Ally:</div>
          <div class="cmd-grid">${btns}<button class="gb-btn" data-cmd="BACK">Back</button></div>
        `;
      }
    } else {
      actionsHtml = `<div class="battle-prompt">Executing turn...</div>`;
    }

    el.innerHTML = `
      <div class="battle-hud">
        <div class="party-strip">${partyHtml}</div>
        <div class="gb-panel cmd-box">${actionsHtml}</div>
      </div>
    `;

    el.querySelectorAll('[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('data-cmd');
        if (cmd === 'BACK') {
          this.battleSubMode = 'ROOT';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        } else if (cmd === 'UNDO') {
          combatSystem.undoLastCommand();
          this.battleSubMode = 'ROOT';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        } else if (cmd === 'ATTACK') {
          this.pendingSkillOrItem = { type: 'ATTACK' };
          this.battleSubMode = 'TARGET_ENEMY';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        } else if (cmd === 'SKILL') {
          this.battleSubMode = 'SKILL';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        } else if (cmd === 'ITEM') {
          this.battleSubMode = 'ITEM';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        } else if (cmd === 'DEFEND' || cmd === 'FLEE') {
          combatSystem.submitAllyCommand(gs, { type: cmd });
          this.battleSubMode = 'ROOT';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        }
      });
    });

    el.querySelectorAll('[data-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skillId = btn.getAttribute('data-skill');
        const sk = SKILLS[skillId];
        if (sk.target === 'SINGLE_ENEMY') {
          this.pendingSkillOrItem = { type: 'SKILL', skillId };
          this.battleSubMode = 'TARGET_ENEMY';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        } else if (sk.target === 'SINGLE_ALLY') {
          this.pendingSkillOrItem = { type: 'SKILL', skillId };
          this.battleSubMode = 'TARGET_ALLY';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        } else {
          combatSystem.submitAllyCommand(gs, { type: 'SKILL', skillId });
          this.battleSubMode = 'ROOT';
          this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
        }
      });
    });

    el.querySelectorAll('[data-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-item');
        this.pendingSkillOrItem = { type: 'ITEM', itemId };
        this.battleSubMode = 'TARGET_ALLY';
        this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
      });
    });

    el.querySelectorAll('[data-target-enemy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetIndex = Number(btn.getAttribute('data-target-enemy'));
        combatSystem.submitAllyCommand(gs, { ...this.pendingSkillOrItem, targetIndex });
        this.battleSubMode = 'ROOT';
        this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
      });
    });

    el.querySelectorAll('[data-target-ally]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetIndex = Number(btn.getAttribute('data-target-ally'));
        combatSystem.submitAllyCommand(gs, { ...this.pendingSkillOrItem, targetIndex });
        this.battleSubMode = 'ROOT';
        this.renderOverlay(STATE_IDS.BATTLE, combatSystem);
      });
    });
  }

  _renderPauseMenu(el) {
    const gs = this.getGameState();
    const isFromTitle = this.stateMachine.previous === STATE_IDS.TITLE;

    const tabs = isFromTitle
      ? `<button class="gb-btn active">SAVE / LOAD</button>`
      : ['PARTY', 'BAG', 'QUESTS', 'SAVE']
          .map(
            (t) =>
              `<button class="gb-btn ${this.activeMenuTab === t ? 'active' : ''}" data-tab="${t}">${t}</button>`
          )
          .join('');

    let bodyHtml = '';
    if (this.activeMenuTab === 'PARTY' && !isFromTitle) {
      const m = gs.party[this.selectedMemberIdx] || gs.party[0];
      const eff = this.partySystem.getEffectiveStats(m);
      const memberBtns = gs.party
        .map(
          (p, i) =>
            `<button class="gb-btn ${i === this.selectedMemberIdx ? 'active' : ''}" data-member="${i}">${p.name} Lv.${p.level}</button>`
        )
        .join('');
      const gearInBag = gs.inventory.filter((e) =>
        ['WEAPON', 'ARMOR', 'ACCESSORY'].includes(ITEMS[e.itemId]?.category)
      );
      const gearHtml =
        gearInBag.length > 0
          ? gearInBag
              .map(
                (e) =>
                  `<button class="gb-btn small" data-equip="${e.itemId}">Equip ${ITEMS[e.itemId].name} (${e.qty})</button>`
              )
              .join('')
          : '<span class="muted">No spare gear in bag.</span>';

      bodyHtml = `
        <div class="sub-row">${memberBtns}</div>
        <div class="stat-box">
          <div><b>${m.name}</b> · ${m.race} ${m.className} (Lv.${m.level})</div>
          <div>HP ${m.hp}/${eff.maxHp} · MP ${m.mp}/${eff.maxMp} · EXP ${m.exp}/${m.nextExp}</div>
          <div>ATK ${eff.atk} · DEF ${eff.def} · MAG ${eff.mag} · SPD ${eff.spd}</div>
          <div class="gear-list">
            WPN: ${ITEMS[m.equipment.weapon]?.name || '-'} |
            ARM: ${ITEMS[m.equipment.armor]?.name || '-'} |
            ACC: ${ITEMS[m.equipment.accessory]?.name || '-'}
          </div>
        </div>
        <div class="gear-swap">${gearHtml}</div>
      `;
    } else if (this.activeMenuTab === 'BAG' && !isFromTitle) {
      const rows =
        gs.inventory.length > 0
          ? gs.inventory
              .map((entry) => {
                const item = ITEMS[entry.itemId];
                const canUse = item.category === 'CONSUMABLE';
                return `
                  <div class="bag-row">
                    <span>${item.name} x${entry.qty} <small>(${item.description})</small></span>
                    ${canUse ? `<button class="gb-btn small" data-use="${entry.itemId}">Use</button>` : ''}
                  </div>
                `;
              })
              .join('')
          : '<div class="muted">Bag is empty.</div>';
      bodyHtml = `<div class="scroll-list">${rows}</div>`;
    } else if (this.activeMenuTab === 'QUESTS' && !isFromTitle) {
      const qHtml = Object.entries(gs.quests)
        .map(([qid, st]) => {
          const q = QUESTS[qid];
          return `
            <div class="quest-row">
              <div><b>[${q.type}] ${q.title}</b> — ${st.status}</div>
              <small>${q.stages[st.stage]}</small>
            </div>
          `;
        })
        .join('');
      const secCount = gs.secrets.length;
      const totalSec = Object.keys(SECRETS).length;
      const secNames = gs.secrets.map((sid) => SECRETS[sid]?.name).join(', ') || 'None yet';
      bodyHtml = `
        <div class="scroll-list">
          ${qHtml}
          <div class="quest-row">
            <div><b>Secrets Discovered: ${secCount} / ${totalSec}</b></div>
            <small>${secNames}</small>
          </div>
        </div>
      `;
    } else {
      const slots = this.saveManager.getSlotSummaries();
      const slotRows = slots
        .map((s) => {
          const desc = s.empty
            ? 'Empty Slot'
            : `${s.summary.leaderName} Lv.${s.summary.leaderLevel} · Party ${s.summary.partySize} · Secrets ${s.summary.secretsCount}`;
          return `
            <div class="bag-row">
              <span>Slot ${s.slot + 1}: ${desc}</span>
              <div>
                ${!isFromTitle ? `<button class="gb-btn small" data-save-slot="${s.slot}">Save</button>` : ''}
                ${!s.empty ? `<button class="gb-btn small" data-load-slot="${s.slot}">Load</button>` : ''}
              </div>
            </div>
          `;
        })
        .join('');
      bodyHtml = `
        <div class="scroll-list">${slotRows}</div>
        <div class="sub-row">
          ${!isFromTitle ? '<button class="gb-btn small" id="btn-export-json">Export JSON</button>' : ''}
          <button class="gb-btn small" id="btn-import-json">Import JSON</button>
        </div>
      `;
    }

    el.innerHTML = `
      <div class="gb-panel menu-panel">
        <div class="menu-tabs">${tabs}<button class="gb-btn" id="btn-close-menu">Close</button></div>
        <div class="menu-body">${bodyHtml}</div>
      </div>
    `;

    el.querySelector('#btn-close-menu')?.addEventListener('click', () => {
      this.stateMachine.transition(isFromTitle ? STATE_IDS.TITLE : STATE_IDS.EXPLORE);
    });
    el.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this.activeMenuTab = b.getAttribute('data-tab');
        this.renderOverlay(STATE_IDS.MENU);
      })
    );
    el.querySelectorAll('[data-member]').forEach((b) =>
      b.addEventListener('click', () => {
        this.selectedMemberIdx = Number(b.getAttribute('data-member'));
        this.renderOverlay(STATE_IDS.MENU);
      })
    );
    el.querySelectorAll('[data-equip]').forEach((b) =>
      b.addEventListener('click', () => {
        this.partySystem.equipItem(gs, this.selectedMemberIdx, b.getAttribute('data-equip'));
        this.renderOverlay(STATE_IDS.MENU);
      })
    );
    el.querySelectorAll('[data-use]').forEach((b) =>
      b.addEventListener('click', () => {
        const res = this.partySystem.useConsumable(gs, b.getAttribute('data-use'), 0);
        this.showToast(res.message);
        this.renderOverlay(STATE_IDS.MENU);
      })
    );
    el.querySelectorAll('[data-save-slot]').forEach((b) =>
      b.addEventListener('click', () => {
        const slot = Number(b.getAttribute('data-save-slot'));
        this.saveManager.saveSlot(slot, gs);
        this.showToast(`Saved to Slot ${slot + 1}!`);
        this.renderOverlay(STATE_IDS.MENU);
      })
    );
    el.querySelectorAll('[data-load-slot]').forEach((b) =>
      b.addEventListener('click', () => {
        const slot = Number(b.getAttribute('data-load-slot'));
        const loaded = this.saveManager.loadSlot(slot);
        if (loaded) {
          this.setGameState(loaded);
          this.showToast(`Loaded Slot ${slot + 1}!`);
          this.stateMachine.transition(STATE_IDS.EXPLORE);
        }
      })
    );
    el.querySelector('#btn-export-json')?.addEventListener('click', () => {
      const json = this.saveManager.exportJson(gs);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'redstarfall-save.json';
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('Save exported!');
    });
    el.querySelector('#btn-import-json')?.addEventListener('click', () => this._promptImportJson());
  }

  _promptImportJson() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const loaded = this.saveManager.importJson(text);
        this.setGameState(loaded);
        this.showToast('Save imported!');
        this.stateMachine.transition(STATE_IDS.EXPLORE);
      } catch (err) {
        this.showToast(`Import failed: ${err.message}`);
      }
    };
    input.click();
  }

  _renderShop(el) {
    const gs = this.getGameState();
    const rows = VILLAGE_SHOP_STOCK.map((itemId) => {
      const item = ITEMS[itemId];
      return `
        <div class="bag-row">
          <span>${item.name} (${item.price}G) <small>${item.description}</small></span>
          <button class="gb-btn small" data-buy="${itemId}">Buy</button>
        </div>
      `;
    }).join('');
    el.innerHTML = `
      <div class="gb-panel menu-panel">
        <div class="menu-tabs">
          <span>Trader Finn · Gold: ${gs.gold}G</span>
          <button class="gb-btn" id="btn-close-shop">Leave</button>
        </div>
        <div class="scroll-list">${rows}</div>
      </div>
    `;
    el.querySelector('#btn-close-shop')?.addEventListener('click', () => {
      this.stateMachine.transition(STATE_IDS.EXPLORE);
    });
    el.querySelectorAll('[data-buy]').forEach((b) =>
      b.addEventListener('click', () => {
        const res = this.partySystem.buyItem(gs, b.getAttribute('data-buy'));
        this.showToast(res.message);
        this.renderOverlay(STATE_IDS.SHOP);
      })
    );
  }

  _renderEndScreen(el, victory) {
    const gs = this.getGameState();
    const totalSec = Object.keys(SECRETS).length;
    el.innerHTML = `
      <div class="gb-panel title-screen">
        <h1>${victory ? 'VICTORY!' : 'GAME OVER'}</h1>
        <p>${
          victory
            ? 'Malakor is defeated and the Crimson Star shines peacefully over Starfall Village.'
            : 'The party fell beneath the Red Starfall...'
        }</p>
        ${victory ? `<p>Secrets Found: ${gs.secrets.length} / ${totalSec}</p>` : ''}
        <div class="btn-col">
          <button class="gb-btn primary" id="btn-end-title">TITLE SCREEN</button>
          ${victory ? '<button class="gb-btn" id="btn-keep-exploring">KEEP EXPLORING</button>' : ''}
        </div>
      </div>
    `;
    el.querySelector('#btn-end-title')?.addEventListener('click', () => {
      this.stateMachine.transition(STATE_IDS.TITLE);
    });
    el.querySelector('#btn-keep-exploring')?.addEventListener('click', () => {
      this.stateMachine.transition(STATE_IDS.EXPLORE);
    });
  }
}
