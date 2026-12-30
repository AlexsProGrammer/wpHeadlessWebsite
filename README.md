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

## 🎨 Project Detail Themes

Each project detail page (`/projects/<slug>`) is rendered with one of several radically different layout themes. The active theme is determined as follows:

1. If the WordPress ACF field `theme_layout` on the project is set to a specific theme key, that theme is used.
2. If `theme_layout` is unset, empty, or `random`, a theme is picked at random from the **random pool** below and persisted in `sessionStorage` per slug for the duration of the session.
3. Themes prefixed with `custom_` are **never** picked by the random rotation. They can only be assigned explicitly via the ACF field.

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
2. Import & register it in `src/pages/projects/[slug].astro`:
   - Add a `<div class="theme-wrapper" data-theme-id="theme_<key>">` block.
   - For random-pool themes, add the key to the `RANDOM_THEMES` array.
   - For custom themes, do **not** add to `RANDOM_THEMES`.
3. Add a row to the appropriate table above.
