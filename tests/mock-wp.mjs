// Minimal stand-in for the WordPress REST API, used by the build and the tests.
// Serves two datasets:
//   /wp-json/wp/v2/...          normal data, including awkward titles and links
//   /hostile/wp-json/wp/v2/...  same, but the "</script>" projects are highlighted
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const PORT = Number(process.env.MOCK_WP_PORT || 4555);
const ORIGIN = `http://127.0.0.1:${PORT}`;

// A raster image (1200 × 630), so that the build has something to resize.
const PHOTO = readFileSync(new URL('../public/og-image.png', import.meta.url));

const IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500">
<rect width="800" height="500" fill="#1d1a3a"/><circle cx="400" cy="250" r="120" fill="#00f0ff"/></svg>`;

const THEMES = [
  'theme_apple_spatial', 'theme_terminal_dark', 'theme_minimal_grid', 'theme_split_screen',
  'theme_orbital_flow', 'theme_blueprint_schematic', 'theme_hud_telemetry', 'theme_glass_cascade',
  'custom_memorysnatcher',
];

// [slug, rendered title, extra ACF fields]. Titles are encoded the way WordPress sends them.
const ENTRIES = [
  ['ampersand-apostrophe', 'Tom &amp; Jerry&#8217;s App &#8211; v2', { highlighted_b: true }],
  ['script-title', 'Break </script> Out', {}],
  ['encoded-script-title', 'Encoded &lt;/script&gt; Title', {}],
  ['unknown-theme', 'Unknown Theme', { theme_layout: 'theme_does_not_exist' }],
  ['javascript-link', 'Unsafe Link', { github_url: 'javascript:alert(1)' }],
  ...THEMES.slice(0, 8).map((theme, i) => [
    `project-${i + 1}`, `Project ${i + 1}`, { theme_layout: theme, highlighted_b: i < 3 },
  ]),
];

function projects(hostile) {
  return ENTRIES.map(([slug, title, extra], i) => ({
    id: i + 1,
    slug,
    date: '2026-01-15T12:00:00',
    link: `${ORIGIN}/page/${slug}`,
    featured_media: 100 + i,
    title: { rendered: title },
    excerpt: { rendered: `<p>Short description of project ${i + 1}.</p>` },
    content: { rendered: `<h2>About</h2><p>Body text of project ${i + 1}.</p><ul><li>One</li><li>Two</li></ul><img src="${ORIGIN}/image.svg" alt="" onerror="window.__injected = true"><script>window.__injected = true</script>` },
    acf: {
      tech_stack: 'Astro, TypeScript, WordPress',
      github_url: 'https://example.com/repo',
      project_features: 'Fast: loads quickly\nSmall: few bytes',
      ...extra,
      ...(hostile && slug.endsWith('script-title') ? { highlighted_b: true } : {}),
    },
    _embedded: { 'wp:featuredmedia': [{ source_url: `${ORIGIN}/image.png`, alt_text: title }] },
  }));
}

createServer((req, res) => {
  const url = new URL(req.url, ORIGIN);

  if (url.pathname === '/image.svg') {
    res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
    return res.end(IMAGE);
  }

  if (url.pathname === '/image.png') {
    res.writeHead(200, { 'Content-Type': 'image/png' });
    return res.end(PHOTO);
  }

  const match = url.pathname.match(/^(\/hostile)?\/wp-json\/wp\/v2\/projects$/);
  if (!match) {
    res.writeHead(404);
    return res.end('Not found');
  }

  let list = projects(Boolean(match[1]));
  const slug = url.searchParams.get('slug');
  if (slug) list = list.filter((p) => p.slug === slug);

  const perPage = Number(url.searchParams.get('per_page') || 10);
  const page = Number(url.searchParams.get('page') || 1);
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'X-WP-TotalPages': String(Math.max(1, Math.ceil(list.length / perPage))),
  });
  res.end(JSON.stringify(list.slice((page - 1) * perPage, page * perPage)));
}).listen(PORT, '127.0.0.1', () => console.log(`Mock WordPress on ${ORIGIN}`));
