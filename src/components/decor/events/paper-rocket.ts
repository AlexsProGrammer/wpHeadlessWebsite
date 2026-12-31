import { create, wait } from './util';

/** A paper rocket starts from the clicked contact link. The mail link is not delayed. */
export async function paperRocket(source: Element, signal: AbortSignal): Promise<void> {
  const rect = source.getBoundingClientRect();
  const rocket = create(
    'event-paper',
    document.body,
    '<svg viewBox="0 0 24 24"><path d="M2 11l20-9-7 20-3.500-7.500z" fill="#fff"/><path d="M11.500 14.500L22 2 2 11z" fill="#ffd9a0"/></svg>',
  );
  rocket.style.left = `${rect.left + rect.width / 2}px`;
  rocket.style.top = `${rect.top}px`;
  rocket.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
      { transform: 'translate(10px, -50px) scale(1.1)', opacity: 1, offset: 0.25 },
      { transform: 'translate(140px, -220px) scale(0.7)', opacity: 0 },
    ],
    { duration: 1300, easing: 'cubic-bezier(0.4, 0, 0.7, 1)', fill: 'forwards' },
  );
  await wait(1300, signal);
  rocket.remove();
}
