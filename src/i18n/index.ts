// Build-time helpers. Do not import this from a browser script: it brings every
// text of both languages with it. Pages hand the few texts scripts need over as data.
import { dictionaries, type TranslationKey } from './translations';
import type { Lang } from './paths';

export type { TranslationKey } from './translations';
export * from './paths';

export type Translate = (key: TranslationKey) => string;

export function useTranslations(lang: Lang): Translate {
  return (key) => dictionaries[lang][key];
}

/** The given keys with their texts, to pass on to a browser script. */
export function pickTexts(lang: Lang, keys: TranslationKey[]): Record<string, string> {
  return Object.fromEntries(keys.map((key) => [key, dictionaries[lang][key]]));
}
