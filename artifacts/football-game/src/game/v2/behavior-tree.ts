/**
 * Minimal behavior-tree primitives for AI.
 *
 * Each node returns a `Status` per tick. Composites combine children:
 *   - Sequence: run children left→right, fail on first FAILURE, succeed when all SUCCESS
 *   - Selector: run children left→right, succeed on first SUCCESS, fail when all fail
 *   - Parallel: tick all children every frame; success/fail by policy
 *
 * Leaves are `Action` nodes — pure functions that read context and return Status.
 *
 * Designed for: per-entity AI (QB target selection, safety pursuit, RB lane
 * choice, blocker assignment). Not used for global state — that's the FSM.
 */

export type Status = 'success' | 'failure' | 'running';

export interface BTNode<TCtx> {
  tick(ctx: TCtx, dt: number): Status;
  /** Optional reset hook called when the tree restarts (e.g. between plays). */
  reset?(): void;
}

// ── Composites ────────────────────────────────────────────────────────────

export class Sequence<TCtx> implements BTNode<TCtx> {
  private idx = 0;
  constructor(private readonly children: BTNode<TCtx>[]) {}
  tick(ctx: TCtx, dt: number): Status {
    while (this.idx < this.children.length) {
      const s = this.children[this.idx].tick(ctx, dt);
      if (s === 'running') return 'running';
      if (s === 'failure') { this.reset(); return 'failure'; }
      this.idx++;
    }
    this.reset();
    return 'success';
  }
  reset(): void { this.idx = 0; for (const c of this.children) c.reset?.(); }
}

export class Selector<TCtx> implements BTNode<TCtx> {
  private idx = 0;
  constructor(private readonly children: BTNode<TCtx>[]) {}
  tick(ctx: TCtx, dt: number): Status {
    while (this.idx < this.children.length) {
      const s = this.children[this.idx].tick(ctx, dt);
      if (s === 'running') return 'running';
      if (s === 'success') { this.reset(); return 'success'; }
      this.idx++;
    }
    this.reset();
    return 'failure';
  }
  reset(): void { this.idx = 0; for (const c of this.children) c.reset?.(); }
}

export class Parallel<TCtx> implements BTNode<TCtx> {
  constructor(
    private readonly children: BTNode<TCtx>[],
    private readonly policy: 'all' | 'any' = 'all',
  ) {}
  tick(ctx: TCtx, dt: number): Status {
    let successes = 0, failures = 0;
    for (const c of this.children) {
      const s = c.tick(ctx, dt);
      if (s === 'success') successes++;
      else if (s === 'failure') failures++;
    }
    if (this.policy === 'all') {
      if (failures > 0) return 'failure';
      if (successes === this.children.length) return 'success';
    } else {
      if (successes > 0) return 'success';
      if (failures === this.children.length) return 'failure';
    }
    return 'running';
  }
  reset(): void { for (const c of this.children) c.reset?.(); }
}

// ── Decorators ────────────────────────────────────────────────────────────

/** Inverts success ↔ failure. */
export class Inverter<TCtx> implements BTNode<TCtx> {
  constructor(private readonly child: BTNode<TCtx>) {}
  tick(ctx: TCtx, dt: number): Status {
    const s = this.child.tick(ctx, dt);
    if (s === 'success') return 'failure';
    if (s === 'failure') return 'success';
    return 'running';
  }
  reset(): void { this.child.reset?.(); }
}

/** Always returns SUCCESS regardless of child outcome (best-effort). */
export class AlwaysSucceed<TCtx> implements BTNode<TCtx> {
  constructor(private readonly child: BTNode<TCtx>) {}
  tick(ctx: TCtx, dt: number): Status {
    const s = this.child.tick(ctx, dt);
    return s === 'running' ? 'running' : 'success';
  }
  reset(): void { this.child.reset?.(); }
}

// ── Leaves ────────────────────────────────────────────────────────────────

/** Adapt a plain function into a BT node. */
export class Action<TCtx> implements BTNode<TCtx> {
  constructor(private readonly fn: (ctx: TCtx, dt: number) => Status) {}
  tick(ctx: TCtx, dt: number): Status { return this.fn(ctx, dt); }
}

/** Predicate condition — returns SUCCESS if true, FAILURE if false. */
export class Condition<TCtx> implements BTNode<TCtx> {
  constructor(private readonly pred: (ctx: TCtx) => boolean) {}
  tick(ctx: TCtx): Status { return this.pred(ctx) ? 'success' : 'failure'; }
}
