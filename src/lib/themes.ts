// The list of project themes. Every key needs an entry in the theme map of pages/projects/[slug].astro.

/** Themes a project gets when it does not pin one. */
export const RANDOM_THEMES = [
  'theme_apple_spatial',
  'theme_terminal_dark',
  'theme_minimal_grid',
  'theme_split_screen',
  'theme_orbital_flow',
  'theme_blueprint_schematic',
  'theme_hud_telemetry',
  'theme_glass_cascade',
  'theme_data_pipeline',
  'theme_neon_cyber',
  'theme_editorial_zine',
  'theme_void',
  'theme_horror_crt',
] as const;

/** Themes made for one project. Only used when ACF `theme_layout` names them. */
export const CUSTOM_THEMES = ['custom_memorysnatcher'] as const;

export type ThemeKey = (typeof RANDOM_THEMES)[number] | (typeof CUSTOM_THEMES)[number];

/** FNV-1a, so that similar slugs still spread over the pool. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  }
  return value >>> 0;
}

/**
 * The theme of a project, chosen at build time: ACF `theme_layout` if it is valid,
 * otherwise one from the pool that depends only on the slug.
 */
export function themeFor(value: unknown, slug: string): ThemeKey {
  const known: readonly string[] = [...RANDOM_THEMES, ...CUSTOM_THEMES];
  if (typeof value === 'string' && known.includes(value)) return value as ThemeKey;
  if (value && value !== 'random') {
    console.warn(`[wp] ${slug}: unknown theme_layout ${JSON.stringify(value)}, using the theme of the slug`);
  }
  return RANDOM_THEMES[hash(slug) % RANDOM_THEMES.length];
}
