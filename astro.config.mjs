// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // Build a static site (HTML/CSS/JS) suitable for hosting on
  // static hosts like GitHub Pages, Netlify, Vercel (static), etc.
  output: 'static',
  // Production address, used for canonical links, link previews and the sitemap.
  site: 'https://pro-grammer.dev',
  integrations: [sitemap()],
  // Astro 7 defaults to JSX whitespace rules, which would join adjacent inline elements.
  compressHTML: true,
  vite: {
    // Keeps the vendor prefixes older browsers need (Astro 7 would target esnext).
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
  },
});
