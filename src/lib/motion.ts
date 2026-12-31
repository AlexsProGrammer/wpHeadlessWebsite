/** Whether the visitor asks the system for less motion. */
const query = window.matchMedia('(prefers-reduced-motion: reduce)');

export function prefersReducedMotion(): boolean {
  return query.matches;
}

/** Runs `listener` whenever the setting changes, so no reload is needed. */
export function onMotionChange(listener: (reduced: boolean) => void): void {
  query.addEventListener('change', (event) => listener(event.matches));
}
