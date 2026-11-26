/**
 * Unified Input Manager for Keyboard & Game Boy virtual controls.
 * Actions: UP, DOWN, LEFT, RIGHT, A, B, START, SELECT.
 * Inputs: Keyboard events and virtual button press/release calls.
 * Outputs: Held state (isDown) and edge-triggered state (justPressed).
 * Dependencies: None.
 */
export const INPUT_ACTIONS = Object.freeze({
  UP: 'UP',
  DOWN: 'DOWN',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT',
  A: 'A',
  B: 'B',
  START: 'START',
  SELECT: 'SELECT',
});

const KEY_MAP = new Map([
  ['ArrowUp', INPUT_ACTIONS.UP],
  ['KeyW', INPUT_ACTIONS.UP],
  ['ArrowDown', INPUT_ACTIONS.DOWN],
  ['KeyS', INPUT_ACTIONS.DOWN],
  ['ArrowLeft', INPUT_ACTIONS.LEFT],
  ['KeyA', INPUT_ACTIONS.LEFT],
  ['ArrowRight', INPUT_ACTIONS.RIGHT],
  ['KeyD', INPUT_ACTIONS.RIGHT],
  ['KeyZ', INPUT_ACTIONS.A],
  ['Enter', INPUT_ACTIONS.A],
  ['Space', INPUT_ACTIONS.A],
  ['KeyX', INPUT_ACTIONS.B],
  ['Escape', INPUT_ACTIONS.B],
  ['Backspace', INPUT_ACTIONS.B],
  ['KeyM', INPUT_ACTIONS.START],
  ['ShiftRight', INPUT_ACTIONS.START],
  ['KeyN', INPUT_ACTIONS.SELECT],
  ['Tab', INPUT_ACTIONS.SELECT],
]);

export class InputManager {
  constructor() {
    this.held = new Set();
    this.pressedQueue = new Set();
    this._onFirstInteract = null;

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const action = KEY_MAP.get(e.code);
      if (action) {
        e.preventDefault();
        this.press(action);
      }
    });

    window.addEventListener('keyup', (e) => {
      const action = KEY_MAP.get(e.code);
      if (action) {
        this.release(action);
      }
    });
  }

  onFirstInteraction(cb) {
    this._onFirstInteract = cb;
  }

  press(action) {
    if (this._onFirstInteract) {
      this._onFirstInteract();
      this._onFirstInteract = null;
    }
    if (!this.held.has(action)) {
      this.pressedQueue.add(action);
    }
    this.held.add(action);
  }

  release(action) {
    this.held.delete(action);
  }

  isDown(action) {
    return this.held.has(action);
  }

  consumePress(action) {
    if (this.pressedQueue.has(action)) {
      this.pressedQueue.delete(action);
      return true;
    }
    return false;
  }

  clearFrame() {
    this.pressedQueue.clear();
  }
}
