let texts: Record<string, string> | undefined;

/** A text of the page's language. The layout hands the event texts over as JSON. */
export function t(key: string): string {
  texts ??= JSON.parse(document.getElementById('event-texts')?.textContent ?? '{}') as Record<string, string>;
  return texts[key] ?? key;
}

export function setText(el: HTMLElement, key: string): void {
  el.textContent = t(key);
}

/** Resolves after `ms`, or at once when the event is aborted. */
export function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = window.setTimeout(done, ms);
    signal.addEventListener('abort', done);
  });
}

export function create(className: string, parent: Element = document.body, html = ''): HTMLElement {
  const el = document.createElement('div');
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = html;
  parent.appendChild(el);
  return el;
}

/** A short message next to a point of the page (viewport coordinates), kept inside the screen. */
export function bubble(x: number, y: number, key: string, href?: string): HTMLElement {
  const el = document.createElement(href ? 'a' : 'div');
  el.className = 'event-bubble';
  if (href) (el as HTMLAnchorElement).href = href;
  else el.setAttribute('role', 'status');
  setText(el, key);
  document.body.appendChild(el);
  const margin = 8;
  const left = Math.min(Math.max(margin, x - el.offsetWidth / 2), document.documentElement.clientWidth - el.offsetWidth - margin);
  const above = y - el.offsetHeight - margin;
  el.style.left = `${left + window.scrollX}px`;
  el.style.top = `${(above < margin ? y + margin : above) + window.scrollY}px`;
  return el;
}

/** Whether no text, control or picture lies under the rectangle. */
export function isClear(x: number, y: number, width: number, height: number): boolean {
  const copy = document.getElementById('hero-copy');
  if (copy && getComputedStyle(copy).visibility !== 'hidden') {
    const r = copy.getBoundingClientRect();
    if (x < r.right && x + width > r.left && y < r.bottom && y + height > r.top) return false;
  }
  for (const fx of [0, 0.5, 1]) {
    for (const fy of [0, 0.5, 1]) {
      const el = document.elementFromPoint(x + width * fx, y + height * fy);
      if (!el) return false;
      if (el.closest('a, button, input, img, .terminal-window, .glass-card, .status-bar')) return false;
      if (Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())) return false;
    }
  }
  return true;
}
