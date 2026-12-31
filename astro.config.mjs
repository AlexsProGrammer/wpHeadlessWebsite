// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

const { PUBLIC_WP_API_URL } = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'PUBLIC_');

/** Only images from the WordPress host are downloaded and resized during the build. */
function wordPressPattern() {
  if (!PUBLIC_WP_API_URL) return [];
  const { protocol, hostname, port } = new URL(PUBLIC_WP_API_URL);
  return [{ protocol: protocol.slice(0, -1), hostname, ...(port && { port }) }];
}

// https://astro.build/config
export default defineConfig({
  // Build a static site (HTML/CSS/JS) suitable for hosting on
  // static hosts like GitHub Pages, Netlify, Vercel (static), etc.
  output: 'static',
  // Production address, used for canonical links, link previews and the sitemap.
  site: 'https://pro-grammer.dev',
  // German at `/`, English at `/en/`.
  i18n: { defaultLocale: 'de', locales: ['de', 'en'], routing: { prefixDefaultLocale: false } },
  integrations: [
    // Lists every page with its counterpart in the other language.
    sitemap({ i18n: { defaultLocale: 'de', locales: { de: 'de', en: 'en' } } }),
  ],
  image: { remotePatterns: wordPressPattern() },
  // Astro 7 defaults to JSX whitespace rules, which would join adjacent inline elements.
  compressHTML: true,
  vite: {
    // Keeps the vendor prefixes older browsers need (Astro 7 would target esnext).
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
  },
});
