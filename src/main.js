/**
 * Main Entry Point for Red Starfall.
 * Wires Core, Data, Systems, and UI, registers FSM states, and starts GameLoop.
 * Dependencies: core/*, data/*, systems/*, ui/*.
 */
import { CANVAS_HEIGHT, CANVAS_WIDTH, CUTSCENE_IDS, EVENT_IDS, MUSIC_IDS, STATE_IDS } from './data/ids.js';
import { MAPS } from './data/maps.js';
import { EventBus } from './core/eventBus.js';
import { StateMachine } from './core/stateMachine.js';
import { GameLoop } from './core/gameLoop.js';
import { INPUT_ACTIONS, InputManager } from './core/inputManager.js';
import { AudioEngine } from './core/audioEngine.js';
import { SaveManager } from './core/saveManager.js';
import { createInitialGameState } from './core/gameState.js';
import { PartySystem } from './systems/partySystem.js';
import { QuestSystem } from './systems/questSystem.js';
import { PuzzleSystem } from './systems/puzzleSystem.js';
import { ExplorationSystem } from './systems/explorationSystem.js';
import { CombatSystem } from './systems/combatSystem.js';
import { CutsceneSystem } from './systems/cutscene.js';
import { SpriteRenderer } from './ui/spriteRenderer.js';
import { VfxManager } from './ui/vfxManager.js';
import { AtmosphereManager } from './ui/atmosphereManager.js';
import { BootScreen } from './ui/bootScreen.js';
import { CutsceneRenderer } from './ui/cutscene_renderer.js';
import { HudRenderer } from './ui/hudRenderer.js';
import { UIController } from './ui/uiController.js';

const canvas = document.getElementById('game-canvas');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const eventBus = new EventBus();
const stateMachine = new StateMachine(eventBus, STATE_IDS.BOOT);
const input = new InputManager();
const audioEngine = new AudioEngine(eventBus);
const saveManager = new SaveManager(eventBus);

let gameState = createInitialGameState();
const getGameState = () => gameState;
const setGameState = (next) => {
  gameState = next;
};

const partySystem = new PartySystem(eventBus);
const questSystem = new QuestSystem(eventBus);
const puzzleSystem = new PuzzleSystem(eventBus);
const spriteRenderer = new SpriteRenderer();
const vfxManager = new VfxManager(eventBus);
const atmosphere = new AtmosphereManager();
const hudRenderer = new HudRenderer();
const bootScreen = new BootScreen(eventBus, stateMachine);
const cutsceneRenderer = new CutsceneRenderer();
const cutsceneSystem = new CutsceneSystem({ eventBus, stateMachine, spriteRenderer });

const uiController = new UIController({
  eventBus,
  stateMachine,
  partySystem,
  saveManager,
  audioEngine,
  getGameState,
  setGameState,
});

const explorationSystem = new ExplorationSystem({
  eventBus,
  stateMachine,
  puzzleSystem,
  partySystem,
  questSystem,
  cutsceneSystem,
  uiBridge: uiController,
});

const combatSystem = new CombatSystem({
  eventBus,
  stateMachine,
  partySystem,
});

uiController.startNewGame = () => {
  gameState = createInitialGameState();
  cutsceneSystem.start(CUTSCENE_IDS.INTRO_STARFALL, () => {
    stateMachine.transition(STATE_IDS.EXPLORE);
  });
};

// Unlock Web Audio on first user interaction
input.onFirstInteraction(() => audioEngine.unlock());
document.addEventListener('pointerdown', () => audioEngine.unlock(), { once: true });

// Virtual Game Boy button bindings
document.querySelectorAll('[data-gb-btn]').forEach((btn) => {
  const action = btn.getAttribute('data-gb-btn');
  const down = (e) => {
    e.preventDefault();
    audioEngine.unlock();
    input.press(action);
  };
  const up = (e) => {
    e.preventDefault();
    input.release(action);
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
});

// Register FSM States
stateMachine.register(STATE_IDS.BOOT, {
  onEnter: () => bootScreen.reset(),
  update: (dt) => {
    const skip = input.consumePress(INPUT_ACTIONS.A) || input.consumePress(INPUT_ACTIONS.START);
    bootScreen.update(dt, skip);
  },
  render: (c) => bootScreen.render(c, uiController.getPalette()),
});

stateMachine.register(STATE_IDS.TITLE, {
  onEnter: () => eventBus.emit(EVENT_IDS.PLAY_MUSIC, { musicId: MUSIC_IDS.TITLE }),
  render: (c) => {
    const pal = uiController.getPalette();
    c.fillStyle = pal.c0;
    c.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  },
});

stateMachine.register(STATE_IDS.EXPLORE, {
  onEnter: () => {
    const mapData = MAPS[gameState.player.mapId];
    eventBus.emit(EVENT_IDS.PLAY_MUSIC, { musicId: mapData.music });
  },
  update: (dt) => {
    gameState.playTimeSeconds += dt;
    explorationSystem.update(dt);

    if (input.consumePress(INPUT_ACTIONS.START)) {
      uiController.activeMenuTab = 'PARTY';
      stateMachine.transition(STATE_IDS.MENU);
      return;
    }
    if (input.consumePress(INPUT_ACTIONS.SELECT)) {
      const nextPhase = atmosphere.cycleTimePhase();
      uiController.showToast(`Time: ${nextPhase}`);
      return;
    }
    if (input.consumePress(INPUT_ACTIONS.A)) {
      explorationSystem.interact(gameState);
      return;
    }

    if (input.isDown(INPUT_ACTIONS.UP)) explorationSystem.tryMove(gameState, 'UP');
    else if (input.isDown(INPUT_ACTIONS.DOWN)) explorationSystem.tryMove(gameState, 'DOWN');
    else if (input.isDown(INPUT_ACTIONS.LEFT)) explorationSystem.tryMove(gameState, 'LEFT');
    else if (input.isDown(INPUT_ACTIONS.RIGHT)) explorationSystem.tryMove(gameState, 'RIGHT');
  },
  render: (c) => {
    const pal = uiController.getPalette();
    const mapData = MAPS[gameState.player.mapId];
    spriteRenderer.renderWorld(c, gameState, mapData, puzzleSystem, pal, atmosphere);
    hudRenderer.renderExploreHud(c, gameState, mapData, pal, atmosphere.getPhaseName());
  },
});

stateMachine.register(STATE_IDS.DIALOGUE, {
  update: () => {
    if (input.consumePress(INPUT_ACTIONS.A) || input.consumePress(INPUT_ACTIONS.B)) {
      uiController.advanceDialogue();
    }
  },
  render: (c) => {
    const pal = uiController.getPalette();
    const mapData = MAPS[gameState.player.mapId];
    spriteRenderer.renderWorld(c, gameState, mapData, puzzleSystem, pal);
  },
});

stateMachine.register(STATE_IDS.CUTSCENE, {
  update: (dt) => {
    cutsceneSystem.update(dt);
    if (input.consumePress(INPUT_ACTIONS.START) || input.consumePress(INPUT_ACTIONS.B)) {
      cutsceneSystem.skip();
      return;
    }
    if (input.consumePress(INPUT_ACTIONS.A)) {
      cutsceneSystem.advance();
    }
  },
  render: (c) => {
    const pal = uiController.getPalette();
    const mapData = MAPS[gameState.player.mapId];
    cutsceneRenderer.render(c, cutsceneSystem.active, gameState, mapData, spriteRenderer, puzzleSystem, pal);
  },
});

stateMachine.register(STATE_IDS.BATTLE, {
  onEnter: (_prev, ctxData) => {
    combatSystem.startBattle(gameState, ctxData);
    uiController.renderOverlay(STATE_IDS.BATTLE, combatSystem);
  },
  update: (dt) => {
    const prevPhase = combatSystem.battle?.phase;
    const prevIdx = combatSystem.battle?.activeAllyIdx;
    combatSystem.update(dt, gameState);
    if (
      combatSystem.battle &&
      (combatSystem.battle.phase !== prevPhase || combatSystem.battle.activeAllyIdx !== prevIdx)
    ) {
      uiController.renderOverlay(STATE_IDS.BATTLE, combatSystem);
    }
  },
  render: (c) => {
    const pal = uiController.getPalette();
    if (combatSystem.battle) {
      hudRenderer.renderBattleScene(c, combatSystem.battle, gameState, spriteRenderer, vfxManager, pal);
    }
  },
});

stateMachine.register(STATE_IDS.MENU, {
  update: () => {
    if (input.consumePress(INPUT_ACTIONS.B) || input.consumePress(INPUT_ACTIONS.START)) {
      stateMachine.transition(stateMachine.previous === STATE_IDS.TITLE ? STATE_IDS.TITLE : STATE_IDS.EXPLORE);
    }
  },
  render: (c) => {
    const pal = uiController.getPalette();
    c.fillStyle = pal.c0;
    c.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  },
});

stateMachine.register(STATE_IDS.SHOP, {
  update: () => {
    if (input.consumePress(INPUT_ACTIONS.B)) {
      stateMachine.transition(STATE_IDS.EXPLORE);
    }
  },
});

stateMachine.register(STATE_IDS.GAME_OVER, {
  onEnter: () => eventBus.emit(EVENT_IDS.PLAY_MUSIC, { musicId: MUSIC_IDS.GAME_OVER }),
});

stateMachine.register(STATE_IDS.VICTORY, {
  onEnter: () => eventBus.emit(EVENT_IDS.PLAY_MUSIC, { musicId: MUSIC_IDS.VICTORY }),
});

// Start Boot & Loop
bootScreen.reset();
const params = new URLSearchParams(window.location.search);
const testScene = params.get('testScene');
const testPhase = params.get('testPhase');
if (testPhase) atmosphere.setPhase(testPhase.toUpperCase());
if (testScene === 'explore') {
  stateMachine.transition(STATE_IDS.EXPLORE);
} else if (testScene === 'battle') {
  stateMachine.transition(STATE_IDS.BATTLE, { enemyIds: ['MALAKOR_THE_FALLEN'], isBoss: true });
} else if (testScene === 'enemies') {
  stateMachine.transition(STATE_IDS.BATTLE, { enemyIds: ['ASH_SLIME', 'SHADOW_WOLF', 'RUNE_SENTINEL'], isBoss: false });
}
const loop = new GameLoop(
  (dt) => {
    spriteRenderer.update(dt);
    atmosphere.update(dt);
    vfxManager.update(dt);
    stateMachine.update(dt);
    input.clearFrame();
  },
  () => {
    ctx.save();
    const shake = vfxManager.getShakeOffset();
    ctx.translate(shake.x, shake.y);
    stateMachine.render(ctx);
    vfxManager.render(ctx, uiController.getPalette());
    ctx.restore();
  }
);
loop.start();
