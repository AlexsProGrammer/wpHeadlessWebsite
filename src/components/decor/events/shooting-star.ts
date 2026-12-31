import { bubble, create, wait } from './util';

// Start and end of each path, in percent of the viewport.
const DIRECTIONS = [
  { x1: -20, y1: 5, x2: 120, y2: 60 },
  { x1: 120, y1: 8, x2: -20, y2: 50 },
  { x1: 110, y1: 2, x2: -10, y2: 70 },
  { x1: 10, y1: -5, x2: 90, y2: 80 },
  { x1: -15, y1: 20, x2: 120, y2: 35 },
] as const;

// [trail colour, glow colour]
const COLORS = [
  ['var(--neon-blue)', 'var(--neon-blue)'],
  ['var(--neon-pink)', 'var(--neon-pink)'],
  ['var(--neon-purple)', 'var(--neon-blue)'],
  ['#ffffff', 'var(--neon-blue)'],
  ['var(--neon-pink)', 'var(--neon-purple)'],
] as const;

/** Sparks and a short message where the star was caught. */
async function burst(x: number, y: number, signal: AbortSignal): Promise<void> {
  const sparks = Array.from({ length: 12 }, (_, i) => {
    const spark = create('event-spark');
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    const angle = (i / 12) * Math.PI * 2;
    const reach = 30 + Math.random() * 35;
    spark.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px) scale(0.2)`, opacity: 0 },
      ],
      { duration: 800, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' },
    );
    return spark;
  });
  const message = bubble(x, y, 'event.wish');
  await wait(2200, signal);
  sparks.forEach((s) => s.remove());
  message.remove();
}

export async function shootingStar(signal: AbortSignal): Promise<void> {
  const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
  const [trail, glow] = COLORS[Math.floor(Math.random() * COLORS.length)];
  const jitter = (Math.random() - 0.5) * 20;

  // The angle depends on the screen shape, so it is measured along the real path.
  const x1 = (dir.x1 / 100) * window.innerWidth;
  const y1 = ((dir.y1 + jitter) / 100) * window.innerHeight;
  const dx = ((dir.x2 - dir.x1) / 100) * window.innerWidth;
  const dy = ((dir.y2 - dir.y1) / 100) * window.innerHeight;

  const clip = create('event-sky');
  const star = create('event-star', clip, '<div class="event-star-hit"></div>');
  star.style.setProperty('--ss-x1', `${x1}px`);
  star.style.setProperty('--ss-y1', `${y1}px`);
  star.style.setProperty('--ss-dx', `${dx}px`);
  star.style.setProperty('--ss-dy', `${dy}px`);
  star.style.setProperty('--ss-angle', `${Math.atan2(dy, dx)}rad`);
  star.style.setProperty('--ss-trail', trail);
  star.style.setProperty('--ss-glow', glow);

  const caught = new Promise<PointerEvent | null>((resolve) => {
    star.firstElementChild!.addEventListener('pointerdown', (e) => resolve(e as PointerEvent), { once: true });
  });
  try {
    const hit = await Promise.race([caught, wait(2400, signal).then(() => null)]);
    if (hit) {
      clip.remove();
      await burst(hit.clientX, hit.clientY, signal);
    }
  } finally {
    clip.remove();
  }
}
