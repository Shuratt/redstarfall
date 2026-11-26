/**
 * Global Finite State Machine for game flow.
 * Inputs: Target state ID (from STATE_IDS) and optional transition context.
 * Outputs: Emits EVENT_IDS.STATE_CHANGED and notifies state lifecycle hooks.
 * Dependencies: ids.js, eventBus.js.
 */
import { EVENT_IDS, STATE_IDS } from '../data/ids.js';

export class StateMachine {
  constructor(eventBus, initialState = STATE_IDS.BOOT) {
    this.eventBus = eventBus;
    this.current = initialState;
    this.previous = null;
    this.handlers = new Map();
  }

  register(stateId, handler) {
    this.handlers.set(stateId, handler);
  }

  transition(nextState, context = {}) {
    if (!Object.values(STATE_IDS).includes(nextState)) {
      throw new Error(`Invalid state transition: ${nextState}`);
    }
    const prev = this.current;
    const prevHandler = this.handlers.get(prev);
    if (prevHandler?.onExit) {
      prevHandler.onExit(nextState, context);
    }

    this.previous = prev;
    this.current = nextState;

    const nextHandler = this.handlers.get(nextState);
    if (nextHandler?.onEnter) {
      nextHandler.onEnter(prev, context);
    }

    this.eventBus.emit(EVENT_IDS.STATE_CHANGED, {
      from: prev,
      to: nextState,
      context,
    });
  }

  update(dt) {
    const handler = this.handlers.get(this.current);
    if (handler?.update) {
      handler.update(dt);
    }
  }

  render(ctx) {
    const handler = this.handlers.get(this.current);
    if (handler?.render) {
      handler.render(ctx);
    }
  }
}
