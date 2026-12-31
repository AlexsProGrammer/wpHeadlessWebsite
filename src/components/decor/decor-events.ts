/**
 * decor-events.ts — one-shot triggers for cosmic decorations.
 *
 * Fires shooting-star after the intro and after navigation, and UFO when the footer
 * enters the viewport (once per session). Also wires the parallax loop.
 * All effects respect prefers-reduced-motion.
 */

let initialized = false;

const SHOOTING_STAR_CHANCE = 0.35;

export function initDecorEvents(): void {
  if (initialized) return;
  initialized = true;
  if (typeof window === 'undefined') return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  setupShootingStar(reduced);
  setupUfo(reduced);
  setupParallax(reduced);
  excludeHeroZone();

  // Again after Astro client-side navigation.
  document.addEventListener('astro:page-load', () => {
    maybeFireShootingStar();
    // Re-run exclusion after navigation because page content changes.
    excludeHeroZone();
  });
}

function maybeFireShootingStar(): void {
  if (Math.random() < SHOOTING_STAR_CHANCE) {
    setTimeout(fireShootingStar, 400 + Math.random() * 600);
  }
}

/** Waits for the intro, which would otherwise hide the star. */
function setupShootingStar(reduced: boolean): void {
  if (reduced) return;
  const loader = document.getElementById('solar-loader-overlay');
  if (!loader || (window as any).__introDone) {
    maybeFireShootingStar();
  } else {
    window.addEventListener('intro:done', maybeFireShootingStar, { once: true });
  }
}

// Possible travel directions for the shooting star.
// Each entry defines start (x,y) and end (x,y) in percent of the viewport.
const SS_DIRECTIONS = [
  // Classic: top-left → bottom-right
  { x1: -20, y1: 5,  x2: 120, y2: 60 },
  // Right → left
  { x1: 120, y1: 8,  x2: -20, y2: 50 },
  // Top-right → bottom-left
  { x1: 110, y1: 2,  x2: -10, y2: 70 },
  // Steep drop: top → bottom-right
  { x1: 10,  y1: -5, x2: 90,  y2: 80 },
  // Shallow: left → far right
  { x1: -15, y1: 20, x2: 120, y2: 35 },
] as const;

const SS_COLORS = [
  // [trail-color, glow-color]
  ['var(--neon-blue)',   'var(--neon-blue)'],
  ['var(--neon-pink)',   'var(--neon-pink)'],
  ['var(--neon-purple)', 'var(--neon-blue)'],
  ['#ffffff',            'var(--neon-blue)'],
  ['var(--neon-pink)',   'var(--neon-purple)'],
] as const;

function fireShootingStar(): void {
  const host = document.querySelector<HTMLElement>('.decor-event--shooting');
  if (!host) return;

  // Pick random direction + color.
  const dir = SS_DIRECTIONS[Math.floor(Math.random() * SS_DIRECTIONS.length)];
  const [trailColor, glowColor] = SS_COLORS[Math.floor(Math.random() * SS_COLORS.length)];

  // Small jitter on starting y so same direction varies each time.
  const yJitter = (Math.random() - 0.5) * 20;

  host.classList.remove('is-firing');
  void host.offsetWidth; // force reflow to restart animation

  // The angle depends on the screen shape, so it is measured along the real path.
  const x1 = (dir.x1 / 100) * window.innerWidth;
  const y1 = ((dir.y1 + yJitter) / 100) * window.innerHeight;
  const dx = ((dir.x2 - dir.x1) / 100) * window.innerWidth;
  const dy = ((dir.y2 - dir.y1) / 100) * window.innerHeight;

  host.style.setProperty('--ss-x1', `${x1}px`);
  host.style.setProperty('--ss-y1', `${y1}px`);
  host.style.setProperty('--ss-dx', `${dx}px`);
  host.style.setProperty('--ss-dy', `${dy}px`);
  host.style.setProperty('--ss-angle', `${Math.atan2(dy, dx)}rad`);
  host.style.setProperty('--ss-trail', trailColor);
  host.style.setProperty('--ss-glow', glowColor);

  host.classList.add('is-firing');
  window.setTimeout(() => host.classList.remove('is-firing'), 2600);
}

function setupUfo(reduced: boolean): void {
  if (reduced) return;
  const host = document.querySelector<HTMLElement>('.decor-event--ufo');
  if (!host) return;
  // Only once per session.
  try {
    if (sessionStorage.getItem('decor:ufo-fired') === '1') return;
  } catch {
    /* ignore */
  }
  const footer = document.querySelector('footer.status-bar');
  if (!(footer instanceof HTMLElement)) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          fireUfo(host, footer);
          try { sessionStorage.setItem('decor:ufo-fired', '1'); } catch { /* ignore */ }
          io.disconnect();
          break;
        }
      }
    },
    { threshold: 0.2 }
  );
  io.observe(footer);
}

function fireUfo(host: HTMLElement, footer: HTMLElement): void {
  // The lane ends at the footer's top edge and scrolls with it.
  const lane = host.parentElement!;
  lane.style.top = `${footer.offsetTop - lane.offsetHeight}px`;
  host.classList.remove('is-firing');
  void host.offsetWidth;
  host.classList.add('is-firing');
  window.setTimeout(() => host.classList.remove('is-firing'), 5200);
}

function setupParallax(reduced: boolean): void {
  if (reduced) return;
  const nodes = document.querySelectorAll<HTMLElement>('.decor--parallax');
  if (!nodes.length) return;
  // The factor never changes, so it is read once and not on every scroll.
  const items = Array.from(nodes, (el) => ({
    el,
    factor: parseFloat(el.style.getPropertyValue('--decor-parallax') || '0.1'),
  }));
  let ticking = false;

  const update = (): void => {
    const y = window.scrollY;
    for (const { el, factor } of items) {
      el.style.setProperty('--decor-scroll', `${(-y * factor).toFixed(2)}px`);
    }
    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    },
    { passive: true }
  );
  update();
}

/**
 * Hide column icons that fall inside the SupernovaHero zone so they don't
 * stack up in the first viewport. Runs after each page paint.
 */
function excludeHeroZone(): void {
  const hero = document.getElementById('hero-scroll-container');
  if (!hero) return; // not on a page with the hero

  // Wait one frame so layout is complete.
  requestAnimationFrame(() => {
    const heroBottom = hero.getBoundingClientRect().bottom + window.scrollY;

    document.querySelectorAll<HTMLElement>('.decor-col .decor').forEach((el) => {
      const col = el.closest<HTMLElement>('.decor-col');
      if (!col) return;
      const colTop = col.getBoundingClientRect().top + window.scrollY;
      const topPct = parseFloat(el.style.getPropertyValue('--decor-top') || '0');
      const colHeight = col.offsetHeight;
      const itemAbsTop = colTop + (topPct / 100) * colHeight;

      if (itemAbsTop < heroBottom + 40) {
        el.style.setProperty('visibility', 'hidden');
        el.style.setProperty('pointer-events', 'none');
      } else {
        el.style.removeProperty('visibility');
        el.style.removeProperty('pointer-events');
      }
    });
  });
}
