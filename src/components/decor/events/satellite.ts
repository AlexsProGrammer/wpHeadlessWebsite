import { create, isClear, wait } from './util';

const SIZE = 64;

const svg = `
<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <g fill="#37357a" stroke="#00f0ff" stroke-width="1">
    <rect x="3" y="30" width="18" height="11"/><rect x="43" y="30" width="18" height="11"/>
  </g>
  <path d="M12 30v11M52 30v11M21 35.500h22" stroke="#b8bedd" stroke-width="1"/>
  <rect x="25" y="28" width="14" height="17" rx="3" fill="#b8bedd"/>
  <circle class="art-blink" cx="32" cy="40" r="2" fill="#ffd9a0"/>
  <g class="sat-dish">
    <path d="M22 16q10 14 20 0z" fill="#e8eaf8"/>
    <path d="M32 23V8" stroke="#8d92bd" stroke-width="1.6"/>
    <circle cx="32" cy="8" r="2" fill="#ffd9a0"/>
  </g>
</svg>`;

/** A free place along the sides of the screen, or null. */
export function satelliteSpot(): { x: number; y: number; fromRight: boolean } | null {
  const width = document.documentElement.clientWidth;
  for (const share of [0.16, 0.32, 0.5, 0.68]) {
    for (const fromRight of [true, false]) {
      const x = fromRight ? width - SIZE - 12 : 12;
      const y = window.innerHeight * share;
      if (isClear(x, y, SIZE, SIZE)) return { x, y, fromRight };
    }
  }
  return null;
}

export async function satellite(signal: AbortSignal): Promise<void> {
  const spot = satelliteSpot();
  if (!spot) return;
  const clip = create('event-sky');
  const el = create('event-satellite', clip, svg);
  el.style.left = `${spot.x}px`;
  el.style.top = `${spot.y}px`;
  const dish = el.querySelector<SVGGElement>('.sat-dish')!;

  const aim = (x: number, y: number) => {
    const angle = Math.atan2(y - (spot.y + SIZE * 0.36), x - (spot.x + SIZE / 2));
    dish.style.transform = `rotate(${angle + Math.PI / 2}rad)`; // the dish points up at rest
  };
  const follow = (e: PointerEvent) => aim(e.clientX, e.clientY);
  aim(window.innerWidth / 2, window.innerHeight / 2);
  window.addEventListener('pointermove', follow, { passive: true });

  const away = `translateX(${spot.fromRight ? SIZE + 30 : -SIZE - 30}px)`;
  try {
    el.animate([{ transform: away }, { transform: 'none' }], { duration: 2500, easing: 'ease-out' });
    await wait(4000, signal);
    create('event-ping', el);
    await wait(2500, signal);
    el.animate([{ transform: 'none' }, { transform: away }], { duration: 2000, easing: 'ease-in', fill: 'forwards' });
    await wait(2000, signal);
  } finally {
    window.removeEventListener('pointermove', follow);
    clip.remove();
  }
}
