// Languages and their addresses. Small enough for browser scripts.

export const LANGS = ['de', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'de';

export function asLang(value: unknown): Lang {
  return value === 'en' ? 'en' : DEFAULT_LANG;
}

/** The German address of a path, without the language prefix. */
export function basePath(pathname: string): string {
  return pathname.replace(/^\/en(?=\/|$)/, '') || '/';
}

/** `/projects` becomes `/en/projects` for English. */
export function localizePath(path: string, lang: Lang): string {
  const base = basePath(path);
  if (lang === DEFAULT_LANG) return base;
  return base === '/' ? `/${lang}/` : `/${lang}${base}`;
}
