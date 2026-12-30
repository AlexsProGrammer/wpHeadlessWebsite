// The list of project themes. Every entry needs a wrapper and a CSS rule in pages/projects/[slug].astro.

/** Themes picked at random when a project does not pin one. */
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
];

/** Themes made for one project. Only used when ACF `theme_layout` names them. */
export const CUSTOM_THEMES = ['custom_memorysnatcher'];

/**
 * The theme pinned by ACF `theme_layout`, or `null` for a random one.
 * An unknown value would hide every theme, so it falls back to random.
 */
export function pinnedTheme(value: unknown, slug: string): string | null {
  if (!value || value === 'random') return null;
  if (typeof value === 'string' && [...RANDOM_THEMES, ...CUSTOM_THEMES].includes(value)) return value;
  console.warn(`[wp] ${slug}: unknown theme_layout ${JSON.stringify(value)}, using a random theme`);
  return null;
}
