// The page's one Lenis instance. MainLayout creates it; other scripts read it
// here. With reduced motion there is none and the page scrolls natively.
import type Lenis from 'lenis';

let instance: Lenis | undefined;

export function setSmoothScroll(lenis: Lenis | undefined): void {
  instance = lenis;
}

export function smoothScroll(): Lenis | undefined {
  return instance;
}
