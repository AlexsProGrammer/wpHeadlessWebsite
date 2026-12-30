// Scroll memory shared by MainLayout and SolarLoader.
// Storage access is wrapped because it can throw (private mode, blocked storage).

const scrollKey = (): string => `scroll-pos-${window.location.pathname}`;

/** True only for back/forward navigation. Links and reloads start fresh. */
export function shouldRestoreScroll(): boolean {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === 'back_forward';
}

export function saveScrollPosition(position: number): void {
  try {
    sessionStorage.setItem(scrollKey(), String(position));
  } catch { /* storage unavailable */ }
}

export function readScrollPosition(): number | null {
  try {
    const saved = sessionStorage.getItem(scrollKey());
    return saved ? parseFloat(saved) : null;
  } catch {
    return null;
  }
}
