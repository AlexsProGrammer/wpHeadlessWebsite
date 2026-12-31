/**
 * decor-events.ts — registers the cosmic events with the director and wires
 * their triggers. Also runs the parallax loop. Rules live in event-director.ts.
 */
import { director, introDone } from './event-director';
import { greetingKey } from './events/time';

let initialized = false;

const SHOOTING_STAR_CHANCE = 0.35;
const IDLE_MS = 40_000;
const RETRY_MS = 3_000;

export function initDecorEvents(): void {
  if (initialized) return;
  initialized = true;
  if (typeof window === 'undefined') return;

  const returning = isReturningVisitor();
  register(returning);
  onIntroDone(() => {
    director.request('greeting');
    director.request('welcome');
    if (Math.random() < SHOOTING_STAR_CHANCE) {
      setTimeout(() => director.request('shooting'), 400 + Math.random() * 600);
    }
    setupFooter();
    runTestSwitch();
  });
  setupIdle();
  setupInteractions();
  setupParallax(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  excludeHeroZone();

  // Again after Astro client-side navigation, because page content changes.
  document.addEventListener('astro:page-load', excludeHeroZone);
}

function onIntroDone(run: () => void): void {
  // Deferred, so that other components have added their listeners.
  if (introDone()) setTimeout(run, 0);
  else window.addEventListener('intro:done', () => setTimeout(run, 0), { once: true });
}

/** Visited in an earlier session. Stays the same for the whole session. */
function isReturningVisitor(): boolean {
  try {
    let value = sessionStorage.getItem('decor:returning');
    if (value === null) {
      value = localStorage.getItem('decor:visited') === '1' ? '1' : '0';
      sessionStorage.setItem('decor:returning', value);
      localStorage.setItem('decor:visited', '1');
    }
    return value === '1';
  } catch {
    return false;
  }
}

/** The element the current reaction starts from, set right before the request. */
let source: Element | null = null;

function register(returning: boolean): void {
  director.register({
    id: 'greeting', trigger: 'load', oncePerSession: false, quiet: true,
    canRun: () => !!document.getElementById('hero-greeting'),
    run: async () => {
      const { setText } = await import('./events/util');
      setText(document.getElementById('hero-greeting')!, greetingKey());
    },
  });
  director.register({
    id: 'welcome', trigger: 'load', oncePerSession: true, quiet: true,
    canRun: () => returning && !!document.getElementById('terminal-history'),
    run: async () => { window.dispatchEvent(new Event('terminal:welcome')); },
  });
  director.register({
    id: 'shooting', trigger: 'load', oncePerSession: false,
    run: async (signal) => (await import('./events/shooting-star')).shootingStar(signal),
  });
  director.register({
    id: 'flyby', trigger: 'footer', oncePerSession: true, calm: true,
    run: async (signal) => (await import('./events/flyby')).footerFlyby(signal),
  });
  director.register({
    id: 'launch', trigger: 'interaction', oncePerSession: false,
    run: async (signal) => (await import('./events/flyby')).launch(signal),
  });
  director.register({
    id: 'astronaut', trigger: 'interaction', oncePerSession: false, calm: true,
    run: async (signal) => (await import('./events/astronaut')).astronautWave(source!, signal),
  });
  director.register({
    id: 'paper', trigger: 'interaction', oncePerSession: false,
    run: async (signal) => (await import('./events/paper-rocket')).paperRocket(source!, signal),
  });
  director.register({
    id: 'satellite', trigger: 'idle', oncePerSession: true,
    run: async (signal) => (await import('./events/satellite')).satellite(signal),
  });
}

/** The fly-by starts when the footer is seen. It retries while the rules say "not now". */
function setupFooter(): void {
  const footer = document.querySelector('footer.status-bar');
  if (!footer) return;
  let retry = 0;
  const io = new IntersectionObserver((entries) => {
    window.clearInterval(retry);
    if (!entries[entries.length - 1].isIntersecting) return;
    const attempt = () => {
      if (!director.request('flyby')) return;
      window.clearInterval(retry);
      io.disconnect();
    };
    retry = window.setInterval(attempt, RETRY_MS);
    attempt();
  }, { threshold: 0.2 });
  io.observe(footer);
}

function setupIdle(): void {
  let timer = 0;
  const reset = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => director.request('satellite'), IDLE_MS);
  };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart']) {
    window.addEventListener(type, reset, { passive: true });
  }
  reset();
}

function setupInteractions(): void {
  const react = (id: string, element: Element) => {
    const previous = source;
    source = element;
    if (!director.request(id)) source = previous;
  };
  const astronaut = (e: Event) => {
    const host = (e.target as Element).closest?.('.decor');
    if (host?.querySelector('.art-astronaut')) react('astronaut', host);
  };
  document.addEventListener('pointerover', astronaut);
  document.addEventListener('click', (e) => {
    astronaut(e);
    const mail = (e.target as Element).closest?.('a[href^="mailto:"]');
    if (mail && !mail.classList.contains('event-bubble')) react('paper', mail);
  });
}

/** `?event=flyby` starts any event for testing. Development and test builds only. */
function runTestSwitch(): void {
  if (!(import.meta.env.DEV || import.meta.env.PUBLIC_EVENT_SWITCH === '1')) return;
  const id = new URLSearchParams(window.location.search).get('event');
  if (!id) return;
  setTimeout(() => {
    if (id === 'astronaut') source = document.querySelector('.art-astronaut')?.closest('.decor') ?? null;
    if (id === 'paper') source = document.querySelector('a[href^="mailto:"]');
    if ((id === 'astronaut' || id === 'paper') && !source) return;
    if (id === 'astronaut' || id === 'paper') source!.scrollIntoView({ block: 'center' });
    if (id === 'flyby') window.scrollTo(0, document.documentElement.scrollHeight);
    director.force(id);
  }, 300);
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
