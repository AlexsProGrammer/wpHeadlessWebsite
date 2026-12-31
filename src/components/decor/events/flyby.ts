import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { prefersReducedMotion } from '../../../lib/motion';
import { shipSvg } from './ship';
import { create, setText, wait } from './util';

gsap.registerPlugin(MotionPathPlugin);

const PARTICLES = 30;

/** A strip that clips the ship at the page edges, so it never causes sideways scrolling. */
function createLane(className: string): HTMLElement {
  return create(`flyby-lane ${className}`, document.querySelector('.cosmic-decor') ?? document.body);
}

async function flyShip(lane: HTMLElement, signal: AbortSignal, onSlow?: () => void): Promise<void> {
  const ship = create('flyby-ship', lane, shipSvg);
  const glow = create('flyby-glow', lane);
  const trail = Array.from({ length: PARTICLES }, () => create('flyby-particle', lane));

  const width = lane.clientWidth;
  const height = lane.clientHeight;
  const size = ship.offsetWidth;
  // The ship stays in the lower part of the lane and never leaves it.
  const low = height - ship.offsetHeight - 6;
  const at = (x: number, y: number) => ({ x, y: low * y });
  gsap.set(ship, { x: -size, y: low });

  const path = gsap.to(ship, {
    motionPath: {
      path: [at(-size, 1), at(width * 0.2, 0.45), at(width * 0.45, 0.25), at(width * 0.62, 0.45), at(width + size, 0.1)],
      curviness: 1.2,
      autoRotate: true,
    },
    duration: 1,
    ease: 'none',
    paused: true,
  });

  let next = 0;
  let flying = false;
  const emit = window.setInterval(() => {
    if (!flying) return;
    const particle = trail[next++ % PARTICLES];
    const x = Number(gsap.getProperty(ship, 'x'));
    const y = Number(gsap.getProperty(ship, 'y')) + ship.offsetHeight * 0.55;
    particle.animate(
      [
        { opacity: 0.85, transform: `translate(${x}px, ${y}px) scale(1)` },
        { opacity: 0, transform: `translate(${x - 14}px, ${y}px) scale(0.2)` },
      ],
      { duration: 900, easing: 'ease-out' },
    );
  }, 35);

  const timeline = gsap.timeline({ paused: true });
  timeline
    .fromTo(glow, { opacity: 0, scale: 0.3, y: low }, { opacity: 1, scale: 1, duration: 0.5, yoyo: true, repeat: 1 })
    .add(() => { flying = true; }, 0.6)
    .to(path, { progress: 0.5, duration: 1.6, ease: 'power2.out' }, 0.6)
    .add(() => {
      onSlow?.();
      ship.querySelector('.ship-windows')?.animate([{ opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }], { duration: 400, iterations: 2 });
      ship.querySelector('.ship-arm')?.animate(
        [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-35deg)' }, { transform: 'rotate(0deg)' }],
        { duration: 400, iterations: 3 },
      );
    })
    .to(path, { progress: 0.58, duration: 1.3, ease: 'none' })
    .to(path, { progress: 1, duration: 1.3, ease: 'power3.in' })
    .add(() => { flying = false; });

  try {
    timeline.play();
    await wait(timeline.duration() * 1000 + 900, signal); // the trail fades out
  } finally {
    window.clearInterval(emit);
    timeline.kill();
    path.kill();
  }
}

async function flyUfo(lane: HTMLElement, signal: AbortSignal, onSlow: () => void): Promise<void> {
  const ufo = create('flyby-ufo', lane);
  const template = document.getElementById('tpl-ufo') as HTMLTemplateElement | null;
  if (template) ufo.appendChild(template.content.cloneNode(true));
  const timer = window.setTimeout(onSlow, 2200);
  await wait(5000, signal);
  window.clearTimeout(timer);
}

/** The thank-you flight above the footer. */
export async function footerFlyby(signal: AbortSignal): Promise<void> {
  const footer = document.querySelector<HTMLElement>('footer.status-bar');
  const status = footer?.querySelector<HTMLElement>('.status-nominal');
  if (!footer || !status) return;

  let thanked: Promise<void> | undefined;
  const thank = () => {
    setText(status, 'footer.thanks');
    thanked = wait(4000, signal);
  };

  if (prefersReducedMotion()) {
    thank();
    await thanked;
    setText(status, 'footer.status');
    return;
  }

  const lane = createLane('flyby-lane--footer');
  // Right above the footer, wherever that is on this screen.
  lane.style.top = `${footer.offsetTop - lane.offsetHeight}px`;
  try {
    await (Math.random() < 0.2 ? flyUfo : flyShip)(lane, signal, thank);
    await thanked;
  } finally {
    lane.remove();
    setText(status, 'footer.status');
  }
}

/** The `launch` command: the same ship across the top of the screen. */
export async function launch(signal: AbortSignal): Promise<void> {
  const lane = createLane('flyby-lane--top');
  try {
    await flyShip(lane, signal);
  } finally {
    lane.remove();
  }
}
