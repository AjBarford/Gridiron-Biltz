/**
 * Typed pub/sub event bus for cross-system signals.
 *
 * Use for things multiple systems care about: tackles, catches, fumbles,
 * scores, snaps, releases. Subscribers: stats recorder, instant replay,
 * audio, commentary, animation triggers, the legacy bridge during migration.
 *
 * Do NOT use for per-frame state — that's what physics/animation modules
 * are for. Events are discrete moments in time.
 */

export type GameEvent =
  | { type: 'snap'; carrierId: number; playKind: 'run' | 'pass' | 'screen' | 'option' | 'special' }
  | { type: 'handoff'; from: number; to: number }
  | { type: 'release'; qbId: number; targetId: number | null; targetX: number; targetY: number }
  | { type: 'catch'; receiverId: number; contested: boolean; yardsInAir: number }
  | { type: 'drop'; receiverId: number; cause: 'broken_up' | 'overthrown' | 'dropped' | 'batted' }
  | { type: 'interception'; defenderId: number; yardsInAir: number }
  | { type: 'tackle'; tacklerId: number; carrierId: number; tackleKind: 'wrap' | 'dive' | 'shoulder' | 'hitstick' }
  | { type: 'fumble'; carrierId: number; recovererId: number | null }
  | { type: 'touchdown'; scorerId: number; team: 'home' | 'away'; method: 'rush' | 'pass' | 'return' }
  | { type: 'safety'; team: 'home' | 'away' }
  | { type: 'first_down'; team: 'home' | 'away' }
  | { type: 'turnover_on_downs'; team: 'home' | 'away' }
  | { type: 'phase_change'; from: string; to: string };

export type EventType = GameEvent['type'];
export type EventOf<T extends EventType> = Extract<GameEvent, { type: T }>;
type Listener<T extends EventType> = (e: EventOf<T>) => void;
type AnyListener = (e: GameEvent) => void;

export class EventBus {
  private readonly listeners = new Map<EventType, Set<AnyListener>>();

  on<T extends EventType>(type: T, fn: Listener<T>): () => void {
    let set = this.listeners.get(type);
    if (!set) { set = new Set(); this.listeners.set(type, set); }
    const wrapped = fn as unknown as AnyListener;
    set.add(wrapped);
    return () => set!.delete(wrapped);
  }

  emit<T extends GameEvent>(event: T): void {
    const set = this.listeners.get(event.type);
    if (!set) return;
    for (const fn of set) {
      try { fn(event); }
      catch (err) { console.error(`[v2/events] listener for "${event.type}" threw`, err); }
    }
  }

  /** Drop all subscribers — useful between games or on engine teardown. */
  clear(): void { this.listeners.clear(); }
}
