import { prefersReducedMotion } from '../../../lib/motion';
import { contactEmail } from '../../../lib/contact';
import { bubble, wait } from './util';

export async function astronautWave(host: Element, signal: AbortSignal): Promise<void> {
  if (!prefersReducedMotion()) {
    host.querySelector('.art-arm')?.animate(
      [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-24deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(0deg)' }],
      { duration: 600, iterations: 3 },
    );
  }
  const rect = host.getBoundingClientRect();
  const message = bubble(rect.left + rect.width / 2, rect.top, 'event.astronaut', `mailto:${contactEmail}`);
  let hovered = false;
  message.addEventListener('pointerenter', () => { hovered = true; });
  message.addEventListener('pointerleave', () => { hovered = false; });
  // Stays while the pointer is on it, so that it can be clicked.
  do await wait(3500, signal); while (hovered && !signal.aborted);
  message.remove();
}
