/**
 * Dungeon Puzzle System (Switches, Pushable Blocks, Sequence Pedestals).
 * Inputs: gameState, mapData, puzzle object, direction.
 * Outputs: Updates puzzleStates & flags; emits PUZZLE_SOLVED / PLAY_SFX / TOAST.
 * Dependencies: ids.js.
 */
import { EVENT_IDS, SFX_IDS } from '../data/ids.js';

const EXPECTED_2F_SEQUENCE = ['SUN', 'MOON', 'STAR'];

export class PuzzleSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  getBlockPos(gameState, mapId, block) {
    const saved = gameState.puzzleStates.pushedBlocks[`${mapId}:${block.id}`];
    return saved ? { x: saved.x, y: saved.y } : { x: block.x, y: block.y };
  }

  tryPushBlock(gameState, mapData, block, dx, dy, isWalkableFn) {
    const pos = this.getBlockPos(gameState, mapData.id, block);
    const nx = pos.x + dx;
    const ny = pos.y + dy;
    if (!isWalkableFn(nx, ny, true)) {
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.BUMP });
      return false;
    }

    gameState.puzzleStates.pushedBlocks[`${mapData.id}:${block.id}`] = { x: nx, y: ny };
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.STEP });

    // Check if block landed on a PLATE puzzle
    const plate = (mapData.puzzles || []).find((p) => p.type === 'PLATE' && p.x === nx && p.y === ny);
    if (plate) {
      this._activateGroupSwitch(gameState, plate);
    }
    return true;
  }

  interactPuzzle(gameState, puzzle) {
    if (puzzle.type === 'SWITCH') {
      if (gameState.flags[puzzle.flag]) {
        return 'The Runic Barrier is already open.';
      }
      const added = this._activateGroupSwitch(gameState, puzzle);
      if (gameState.flags[puzzle.flag]) {
        return 'Click! All 3 seals aligned—the Runic Barrier vanished!';
      }
      return added
        ? `Switch activated! (${gameState.puzzleStates[puzzle.group].length}/${puzzle.requiredCount})`
        : 'This switch is already active.';
    }

    if (puzzle.type === 'PEDESTAL') {
      if (gameState.flags[puzzle.flag]) {
        return 'The Star Gate is already unsealed.';
      }
      const seq = gameState.puzzleStates.obs2fSequence;
      const nextIndex = seq.length;
      if (EXPECTED_2F_SEQUENCE[nextIndex] === puzzle.id) {
        seq.push(puzzle.id);
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CONFIRM });
        if (seq.length === EXPECTED_2F_SEQUENCE.length) {
          gameState.flags[puzzle.flag] = true;
          this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.PUZZLE });
          this.eventBus.emit(EVENT_IDS.PUZZLE_SOLVED, { flag: puzzle.flag });
          return 'SUN -> MOON -> STAR! The Sanctum Star Gate unseals!';
        }
        return `${puzzle.label} ignited! (${seq.length}/3)`;
      } else {
        gameState.puzzleStates.obs2fSequence = [];
        this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CANCEL });
        return `${puzzle.label} fizzled! Sequence reset.`;
      }
    }
    return null;
  }

  _activateGroupSwitch(gameState, puzzle) {
    const arr = gameState.puzzleStates[puzzle.group] || [];
    gameState.puzzleStates[puzzle.group] = arr;
    if (arr.includes(puzzle.id)) return false;
    arr.push(puzzle.id);
    this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.CONFIRM });

    if (arr.length >= puzzle.requiredCount) {
      gameState.flags[puzzle.flag] = true;
      this.eventBus.emit(EVENT_IDS.PLAY_SFX, { sfxId: SFX_IDS.PUZZLE });
      this.eventBus.emit(EVENT_IDS.PUZZLE_SOLVED, { flag: puzzle.flag });
    }
    return true;
  }
}
