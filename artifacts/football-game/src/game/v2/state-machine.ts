/**
 * Generic finite state machine.
 *
 * Used for: game phase, per-entity action state (idle/run/throw/catch/...),
 * play lifecycle (pre_snap → live → result), animation state.
 *
 * Rules:
 *  - States are string literals. Transitions are explicit.
 *  - `onEnter` runs once when entering a state. `onExit` runs once leaving.
 *  - `onUpdate(dt, ctx)` runs every tick while in the state.
 *  - Transitions fire via `dispatch(event, ctx)`. Unknown events are ignored.
 *  - No implicit time-based transitions — caller dispatches explicitly.
 */
export interface StateNode<TState extends string, TEvent extends string, TCtx> {
  onEnter?: (ctx: TCtx) => void;
  onExit?: (ctx: TCtx) => void;
  onUpdate?: (dt: number, ctx: TCtx) => void;
  /** event → next state. Function form lets you guard transitions on ctx. */
  on?: Partial<Record<TEvent, TState | ((ctx: TCtx) => TState | null)>>;
}

export class StateMachine<
  TState extends string,
  TEvent extends string,
  TCtx,
> {
  private _state: TState;
  private readonly nodes: Record<TState, StateNode<TState, TEvent, TCtx>>;
  private timeInState = 0;

  constructor(
    initial: TState,
    nodes: Record<TState, StateNode<TState, TEvent, TCtx>>,
    ctx: TCtx,
  ) {
    this._state = initial;
    this.nodes = nodes;
    nodes[initial]?.onEnter?.(ctx);
  }

  get state(): TState { return this._state; }
  get age(): number { return this.timeInState; }

  update(dt: number, ctx: TCtx): void {
    this.timeInState += dt;
    this.nodes[this._state]?.onUpdate?.(dt, ctx);
  }

  /** Returns true if the event triggered a transition. */
  dispatch(event: TEvent, ctx: TCtx): boolean {
    const handler = this.nodes[this._state]?.on?.[event];
    if (!handler) return false;
    const next: TState | null = typeof handler === 'function'
      ? (handler as (c: TCtx) => TState | null)(ctx)
      : (handler as TState);
    if (!next || next === this._state) return false;
    this.nodes[this._state]?.onExit?.(ctx);
    this._state = next;
    this.timeInState = 0;
    this.nodes[next]?.onEnter?.(ctx);
    return true;
  }

  /** Force a transition without an event (use sparingly — prefer dispatch). */
  force(next: TState, ctx: TCtx): void {
    if (next === this._state) return;
    this.nodes[this._state]?.onExit?.(ctx);
    this._state = next;
    this.timeInState = 0;
    this.nodes[next]?.onEnter?.(ctx);
  }
}
