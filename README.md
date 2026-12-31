# wpHeadlessWebsite

A portfolio website built as a static [Astro](https://astro.build) site. Projects are managed in WordPress and fetched through its REST API **at build time**, so visitors never talk to WordPress for page content. After changing a project in WordPress, rebuild and redeploy the site.

## Setup

You need Node.js 22.23.4 or newer and [pnpm](https://pnpm.io) (the version is pinned in `package.json`). Do not use npm: `pnpm-lock.yaml` is the only lockfile.

```sh
pnpm install
cp .env.example .env   # then set PUBLIC_WP_API_URL
pnpm dev               # http://localhost:4321
```

The WordPress instance needs a `projects` post type that is available at `/wp-json/wp/v2/projects`, with its ACF fields exposed to the REST API.

No WordPress at hand? Run `node tests/mock-wp.mjs` in one terminal, and in another:

```sh
PUBLIC_WP_API_URL=http://127.0.0.1:4555/wp-json/wp/v2 pnpm dev
```

## Events

Small animations live in `src/components/decor/events/`; `event-director.ts` decides when they may run. In `pnpm dev`, or in a build with `PUBLIC_EVENT_SWITCH=1`, add `?event=` to a URL to start one: `flyby`, `launch`, `shooting`, `satellite`, `astronaut`, `paper`, `greeting`, `welcome`. `?hour=19` sets the time of day for the greeting and the sky.

## WordPress data

Everything from WordPress is cleaned in `src/lib/normalize.ts` before a component sees it:

- Titles and excerpts are plain text. Never pass them to `set:html` or `innerHTML`.
- Project content is sanitized. Scripts, forms and event handlers are removed. Iframes are kept only for YouTube and Vimeo; add other hosts to `IFRAME_HOSTS`.
- `github_url` and `download_url` must be `http:` or `https:` addresses.

The build log names what was dropped, in lines starting with `[wp]`. The build fails if the API cannot be reached, if any page of the project list fails, or if there are no projects. For the last case, `ALLOW_EMPTY_PROJECTS=1 pnpm build` publishes anyway.

## Commands

| Command        | Action |
| :------------- | :----- |
| `pnpm dev`     | Development server, reachable from this machine only |
| `pnpm dev:lan` | Development server reachable from your network, for testing on a phone. Use on trusted networks only |
| `pnpm check`   | Type check |
| `pnpm build`   | Build the site to `dist/` |
| `pnpm preview` | Serve the built site locally |
| `pnpm test`    | Build against the mock API and run the browser tests (ports 4555, 4601, 4602) |

Before the first test run, install the browser with `pnpm exec playwright install chromium`.

GitHub Actions runs the type check, a build against the mock API and the tests on every push and pull request.

## Deployment

The output is plain static files. Set the `PUBLIC_` variables from `.env.example` in the build environment, then:

```sh
pnpm install --frozen-lockfile
pnpm build
```

Publish the contents of `dist/` to any static host. The host should serve `404.html` for unknown URLs.

## 🌍 Languages

German lives at `/`, English at `/en/`. All texts are in `src/i18n/translations.ts`; a key missing in English is a type error. Project texts come from WordPress in German only, and English pages say so.

The build writes two 404 pages. `404.html` is German with an English line, so it works on every host. `en/404/index.html` is English; serve it for unknown URLs below `/en/` if the host can:

- nginx: `location /en/ { error_page 404 /en/404/index.html; }`
- Netlify: the line `/en/* /en/404/index.html 404` in `public/_redirects`

The production address is `https://pro-grammer.dev`. For another domain, change `site` in `astro.config.mjs` and the sitemap line in `public/robots.txt`.

### Security headers

These have to be set at the host, because the build output is only files. Check what is sent already with `curl -I https://your-domain`.

```
Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Content-Security-Policy: frame-ancestors 'none'
```

`frame-ancestors` only works as a real header, not as a `<meta>` tag.

### WordPress hardening

- Close `/wp-json/wp/v2/users` for visitors.
- Disable `xmlrpc.php`.
- Use two-factor authentication for admins.
- Keep WordPress and its plugins updated.

## 🖼️ Images

Featured images from the host in `PUBLIC_WP_API_URL` are downloaded during the build, resized, converted to WebP and served with the site. Images from other hosts, and images inside project descriptions, stay where they are and load lazily.

## 🎨 Project Detail Themes

Each project detail page (`/projects/<slug>`) is rendered with one of several radically different layout themes. The active theme is determined as follows:

1. If the WordPress ACF field `theme_layout` on the project is set to a specific theme key, that theme is used.
2. If `theme_layout` is unset, empty, `random` or unknown, a theme from the **random pool** below is derived from the slug. A project keeps its theme across visits and builds, until the slug or the pool changes.

The theme is chosen at build time and only that theme is part of the page.
3. Themes prefixed with `custom_` are **never** picked from the pool. They can only be assigned explicitly via the ACF field.

### Available `theme_layout` keys

#### Random pool (`theme_*`)

| Key                          | Description |
| :--------------------------- | :---------- |
| `theme_apple_spatial`        | Apple-style spatial keynote with glass pills and a hero gradient. |
| `theme_terminal_dark`        | Pure terminal — green-on-black, ASCII boxes, blinking cursor. |
| `theme_minimal_grid`         | Editorial minimalism with a strict 12-column grid. |
| `theme_split_screen`         | Vertical split: large image on one side, content on the other. |
| `theme_orbital_flow`         | Tech-stack satellites orbiting the project image. |
| `theme_blueprint_schematic`  | Engineering blueprint with grid paper and crosshair corners. |
| `theme_hud_telemetry`        | Sci-fi HUD with live clock and corner-bracket framing. |
| `theme_glass_cascade`        | Cascading frosted-glass panels with depth-of-field. |
| `theme_data_pipeline`        | Mono terminal with directional flow arrows between sections. |
| `theme_neon_cyber`           | Synthwave neon — chromatic glitch title and grid horizon. |
| `theme_editorial_zine`       | Print-zine typography with oversized display headlines. |
| `theme_void`                 | Brutalist black-and-white minimalism, all-caps. |
| `theme_horror_crt`           | Corrupted-CRT horror: scanlines, vignette, chromatic-shadow title, evidence-log feature cards. |

#### Custom (ACF-only, never random) (`custom_*`)

| Key                          | Description |
| :--------------------------- | :---------- |
| `custom_memorysnatcher`      | Mirrors the actual MemorySnatcher desktop-app UI (dark sidebar, amber accent, status pills, progress bar). |

### Adding a new theme

1. Create `src/components/themes/Theme<Name>.astro` (or `CustomTheme<Name>.astro` for opt-in only).
2. Import & register it in `src/components/pages/ProjectPage.astro`:
   - Add an entry `theme_<key>: Theme<Name>` to the `THEMES` map.
3. Add the key to `src/lib/themes.ts`: `RANDOM_THEMES` for the random pool, `CUSTOM_THEMES` for opt-in only.
4. Add a row to the appropriate table above.
