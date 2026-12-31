// The one place where data from WordPress is cleaned. Components trust what comes out.
import { decodeHTML, decodeHTMLAttribute } from 'entities';
import sanitizeHtml from 'sanitize-html';

export interface ProjectImage {
  url: string;
  /** Plain text. */
  alt: string;
}

export interface ProjectAcf {
  /** Only `http:` and `https:` addresses. */
  github_url?: string;
  /** Only `http:` and `https:` addresses. */
  download_url?: string;
  tech_stack?: string;
  // Other custom fields come through as WordPress sends them: treat them as plain text.
  [field: string]: any;
}

export interface Project {
  id: number;
  slug: string;
  date?: string;
  link?: string;
  featured_media?: number;
  /** Plain text, NOT HTML. Never pass it to `set:html` or `innerHTML`. */
  title: { rendered: string };
  /** Plain text, NOT HTML. Never pass it to `set:html` or `innerHTML`. */
  excerpt: { rendered: string };
  /** Sanitized HTML. */
  content: { rendered: string };
  acf: ProjectAcf;
  _embedded?: { 'wp:featuredmedia'?: Array<{ source_url?: string; alt_text?: string }> };
}

/** Length of the description made from the content when there is no excerpt (WordPress uses 55). */
const EXCERPT_WORDS = 55;

/** Hosts whose iframes are kept in project content. Any other iframe is removed. */
const IFRAME_HOSTS = ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'];

/** Strips tags, then decodes entities. A lone "<", as in "a < b", is not a tag and stays. */
export function plainText(html: unknown): string {
  if (typeof html !== 'string') return '';
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/(p|div|li|ul|ol|h[1-6]|table|tr|td|th|pre|blockquote|figure|figcaption)>|<br\s*\/?>/gi, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, '');
  return decodeHTML(stripped).replace(/\s+/g, ' ').trim();
}

/** Returns the address if it is a valid `http:` or `https:` URL, otherwise `undefined`. */
export function safeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** An image address found in HTML, where "&" is written as "&amp;". */
export function safeImage(url: unknown, alt: unknown): ProjectImage | null {
  const href = safeUrl(typeof url === 'string' ? decodeHTMLAttribute(url) : url);
  return href ? { url: href, alt: plainText(alt) } : null;
}

// Inline styles the block editor writes. Anything that loads or positions is dropped.
const STYLE_VALUE = [/^(?!.*(url|expression|image-set)\s*\()[^\\]*$/i];
const STYLE_PROPERTIES = [
  'color', 'background-color', 'background', 'text-align', 'text-decoration', 'text-transform',
  'font-size', 'font-style', 'font-weight', 'line-height', 'letter-spacing',
  'width', 'height', 'min-height', 'max-width', 'aspect-ratio', 'object-fit', 'flex-basis',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-color', 'border-width', 'border-style', 'border-radius',
];

function sanitizeContent(html: unknown, slug: string): string {
  if (typeof html !== 'string') return '';
  return sanitizeHtml(html, {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      'img', 'picture', 'source', 'video', 'audio', 'track', 'details', 'summary', 'del', 'ins', 'iframe',
    ],
    allowedAttributes: {
      '*': ['class', 'id', 'style', 'title', 'lang', 'dir', 'role', 'aria-*'],
      a: ['href', 'name', 'target', 'rel', 'download'],
      img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading', 'decoding'],
      source: ['src', 'srcset', 'sizes', 'type', 'media'],
      video: ['src', 'poster', 'controls', 'autoplay', 'loop', 'muted', 'playsinline', 'preload', 'width', 'height'],
      audio: ['src', 'controls', 'loop', 'preload'],
      track: ['src', 'kind', 'srclang', 'label', 'default'],
      iframe: ['src', 'width', 'height', 'allow', 'allowfullscreen', 'loading', 'referrerpolicy', 'frameborder'],
      ol: ['start', 'reversed', 'type'],
      th: ['colspan', 'rowspan', 'scope'],
      td: ['colspan', 'rowspan'],
      blockquote: ['cite'],
      details: ['open'],
    },
    allowedStyles: { '*': Object.fromEntries(STYLE_PROPERTIES.map((p) => [p, STYLE_VALUE])) },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesAppliedToAttributes: ['href', 'src', 'cite', 'poster'],
    transformTags: {
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy', decoding: 'async' } }),
      a: (tagName, attribs) => ({
        tagName,
        attribs: attribs.target ? { ...attribs, rel: 'noopener noreferrer' } : attribs,
      }),
    },
    exclusiveFilter: (frame) => {
      if (frame.tag !== 'iframe') return false;
      const src = safeUrl(frame.attribs.src);
      if (src && IFRAME_HOSTS.includes(new URL(src).hostname)) return false;
      console.warn(`[wp] ${slug}: removed an iframe (${frame.attribs.src || 'no src'})`);
      return true;
    },
  });
}

function cleanLink(value: unknown, field: string, slug: string): string | undefined {
  const url = safeUrl(value);
  if (!url && value) console.warn(`[wp] ${slug}: dropped invalid ${field} ${JSON.stringify(value)}`);
  return url;
}

function truncateWords(text: string, limit: number): string {
  const words = text.split(' ');
  return words.length > limit ? `${words.slice(0, limit).join(' ')} …` : text;
}

/** Turns one raw REST API project into a clean `Project`. */
export function normalizeProject(raw: any): Project {
  const slug = String(raw.slug ?? '');
  // ACF sends an empty array when a project has no fields.
  const acf: ProjectAcf = Array.isArray(raw.acf) ? {} : { ...raw.acf };
  acf.github_url = cleanLink(acf.github_url, 'github_url', slug);
  acf.download_url = cleanLink(acf.download_url, 'download_url', slug);

  const content = sanitizeContent(raw.content?.rendered, slug);
  const excerpt = plainText(raw.excerpt?.rendered)
    || truncateWords(plainText(content), EXCERPT_WORDS);

  return {
    ...raw,
    slug,
    acf,
    title: { rendered: plainText(raw.title?.rendered) || 'Untitled' },
    excerpt: { rendered: excerpt },
    content: { rendered: content },
  };
}
