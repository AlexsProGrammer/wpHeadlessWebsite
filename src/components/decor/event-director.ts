/**
 * event-director.ts — decides if and when a cosmic event may run.
 *
 * No event starts itself: triggers call `director.request(id)`. The animation
 * code is loaded inside `run`, so only when an event is about to happen.
 */
import { prefersReducedMotion, onMotionChange } from '../../lib/motion';

export interface CosmicEvent {
  id: string;
  trigger: 'load' | 'footer' | 'idle' | 'interaction';
  oncePerSession: boolean;
  /** Text only: needs no slot, no pause, and is allowed with reduced motion. */
  quiet?: boolean;
  /** Has a form without movement, which `run` uses with reduced motion. */
  calm?: boolean;
  canRun?: () => boolean;
  run: (signal: AbortSignal) => Promise<void>;
}

const PAUSE = 25_000; // between automatic events
const TYPING = 4_000; // how long after the last key the visitor counts as typing

const events = new Map<string, CosmicEvent>();
let current: { event: CosmicEvent; abort: AbortController } | null = null;
let lastAutomaticEnd = -Infinity;
let lastKey = -Infinity;
let pointerHeld = false;

const sessionKey = (id: string): string => `decor:event:${id}`;

function hasRun(id: string): boolean {
  try { return sessionStorage.getItem(sessionKey(id)) === '1'; } catch { return false; }
}

export function introDone(): boolean {
  return !!(window as any).__introDone || !document.documentElement.classList.contains('show-intro');
}

function mayRun(event: CosmicEvent): boolean {
  if (!introDone()) return false;
  if (prefersReducedMotion() && !event.quiet && !event.calm) return false;
  if (event.oncePerSession && hasRun(event.id)) return false;
  if (event.canRun && !event.canRun()) return false;
  if (event.quiet) return true;
  if (document.hidden) return false;
  // A click or hover replaces a running automatic event, never another reaction.
  if (event.trigger === 'interaction') return current?.event.trigger !== 'interaction';
  return !current
    && !pointerHeld
    && performance.now() - lastKey > TYPING
    && performance.now() - lastAutomaticEnd >= PAUSE;
}

function start(event: CosmicEvent): void {
  if (event.oncePerSession) {
    try { sessionStorage.setItem(sessionKey(event.id), '1'); } catch { /* storage unavailable */ }
  }
  const abort = new AbortController();
  if (!event.quiet) {
    current?.abort.abort();
    current = { event, abort };
  }
  event.run(abort.signal)
    .catch((error) => console.warn(`Event "${event.id}" failed`, error))
    .finally(() => {
      if (event.quiet) return;
      if (event.trigger !== 'interaction') lastAutomaticEnd = performance.now();
      if (current?.abort === abort) current = null;
    });
}

export const director = {
  register(event: CosmicEvent): void {
    events.set(event.id, event);
  },
  /** Starts the event if the rules allow it now. */
  request(id: string): boolean {
    const event = events.get(id);
    if (!event || !mayRun(event)) return false;
    start(event);
    return true;
  },
  /** For the test switch: ignores every rule. */
  force(id: string): void {
    const event = events.get(id);
    if (event) start(event);
  },
};

if (typeof window !== 'undefined') {
  const options = { capture: true, passive: true } as const;
  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.matches?.('input, textarea, [contenteditable="true"]')) lastKey = performance.now();
  }, options);
  window.addEventListener('pointerdown', () => { pointerHeld = true; }, options);
  for (const type of ['pointerup', 'pointercancel', 'blur']) {
    window.addEventListener(type, () => { pointerHeld = false; }, options);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) current?.abort.abort(); });
  onMotionChange(() => current?.abort.abort());
}
