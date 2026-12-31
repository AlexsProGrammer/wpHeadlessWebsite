# Architecture Blueprint

A static [Astro](https://astro.build) 7 site with TypeScript in strict mode. Projects come from the WordPress REST API **at build time**; the output is plain files. See the [README](../../README.md) for setup, environment variables and deployment.

## Directory structure

```
src/
├── pages/                  # Routes: German at /, English under en/. Each file renders one component from components/pages/
├── components/
│   ├── pages/              # Page content shared by both languages
│   ├── SlidingBento.astro  # Home page bento: tabs, four orbiting cards, centre toggle
│   ├── bento/              # One component per topic, the project card, the controller and the styles
│   ├── themes/             # Project page layouts; types.ts holds their shared props
│   ├── decor/              # Decorative icons and the events (event-director.ts, events/)
│   └── *.astro             # Hero, intro loader, terminal, footer, language link and hint
├── layouts/MainLayout.astro
├── i18n/                   # translations.ts (all texts), index.ts (build time), paths.ts (safe for scripts)
└── lib/                    # Helpers (see below)

tests/                      # Playwright tests and mock-wp.mjs, a stand-in for WordPress
public/                     # Served as they are
```

| File in `src/lib/` | Purpose |
| :-- | :-- |
| `api.ts` | WordPress requests with timeout and retry |
| `normalize.ts` | Cleans everything from WordPress before a component sees it |
| `image.ts` | Resizes WordPress images at build time |
| `themes.ts` | Theme keys and the choice of a theme for a project |
| `seeded-random.ts` | Repeatable placement of decoration |
| `smooth-scroll.ts` | The page's one Lenis instance |
| `scroll.ts`, `motion.ts` | Scroll memory, reduced-motion setting |
| `stack.ts`, `contact.ts`, `build-info.ts` | Technology list, contact address, build date and commit |

## Data flow

1. At build time, pages call `getAllProjects()` in `lib/api.ts`. `lib/normalize.ts` sanitizes the answer, and the build fails on errors or an empty list.
2. Texts are rendered at build time from `i18n/translations.ts`. Browser scripts receive only the texts they print.
3. In the browser, plain `<script>` modules add behaviour. There is no UI framework, no hydration and no client router, so every navigation is a full page load.

## The bento

`SlidingBento.astro` renders four cards. Every card holds one face per topic (`About`, `Origin`, `Services`, `Projects`, chosen by the `orbit` prop). `bento/bento-controller.ts` moves the cards and shows the matching face. The styles are global (`bento.css`, then `bento-cards.css`) because the components share them.
