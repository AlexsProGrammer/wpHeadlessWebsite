# Changelog

## [0.0.20] - 2026-12-31

Plan 12. The pages look the same.

### Changed
- The bento is split into one component per topic and one for the project cards (`components/bento/`), with its script in `bento-controller.ts`, its styles in `bento.css` and `bento-cards.css`, and classes instead of inline styles
- The random generator of the decorations and the smooth scroll instance are shared modules in `lib/`
- The CSS of the home page shrank from 104 KB to 74 KB
- The architecture blueprint describes the files that exist. The finished `IMPLEMENTATION.md` moved to `.github/docs/archive/`

### Removed
- `ProjectCard.astro`, the commented-out projects section and its styles on the home page
- 84 unused CSS classes and unused code in the bento, 31 unused translation keys and the `astro:page-load` listeners

### Fixed
- An invalid saved bento topic no longer breaks the layout

## [0.0.19] - 2026-12-31

Plan 11.

### Added
- **English pages** (M13) under `/en/` for home, projects, project pages, legal notice, privacy policy and 404. German stays at `/`
- **Language link** in the footer to the same page in the other language; the choice is kept in `localStorage`
- **Language hint** when the browser or the earlier choice asks for the other language. There is no redirect, and it can be closed
- `hreflang` links for `de`, `en` and `x-default`, both languages in the sitemap, English descriptions and an English preview image

### Changed
- All texts are rendered at build time from `translations.ts`; a missing English key is a type error. Scripts get only the texts they print
- Themed back links such as "[ < ABORT MISSION ]" keep their wording. Theme labels and the satellite hint are translated
- WordPress project texts exist in German only; English pages say so
- The privacy policy names the language choice and the closed hint

### Removed
- `i18n/client.ts`, the `langchange` event and an unused typewriter script on the home page

### Fixed
- The German privacy policy was wider than a 390 px screen

## [0.0.18] - 2026-12-31

Plan 10.

### Added
- **Event director**: one module decides when an event may run: one at a time, 25 s between automatic events, never while the visitor types or holds the pointer down, never before the intro ends. Animation code loads only when an event starts
- **Footer fly-by** (E2): a small ship of its own crosses above the footer once per session and the status line says thank you. About one time in five the UFO flies instead
- **Greeting** (E1) below the hero buttons, by the visitor's time of day
- **Astronaut** (E3): waves on hover or tap and offers a coffee by email. The home page now always shows one
- **Terminal** (E10): hidden commands `coffee`, `launch`, `whoami` and `sudo hire alex`
- **Paper rocket** (E4) from email links, **wishes** (E5) on shooting stars and a **welcome back** (E6) in the terminal
- **Munich sky** (E7): the nebula colours follow the time in Munich
- **Own constellation** (E8): clicks on empty hero sky set up to 8 stars that fade after 20 s
- **Satellite** (E9) after 40 s without input
- Test switch `?event=` (development and test builds only) and browser tests for the events

### Changed
- The shooting star and the UFO run through the director and are removed from the page afterwards
- With reduced motion the greetings and the thank-you text still appear, without movement
- The privacy policy names the visit note kept in `localStorage`

## [0.0.17] - 2026-12-31

Plan 09, phase 1 and the reference drawing of phase 2.

### Changed
- **Astronaut**: redrawn as the reference for all artifacts, with a light from the top left, gold visor, star reflections, tether and a blinking chest light. Details are hidden below 40 px
- Shooting stars appear on 35% of visits (before: 10%)

### Fixed
- **Shooting stars** (A1, A2): they start after the intro and point along their path
- **Floating icons** (A3, A4): they no longer move in step, and rotation no longer jumps once per turn
- **Parallax** (A5): the icons no longer lag behind the scroll
- **UFO** (A6): it flies above the footer and no longer covers its text
- The comet no longer repeats its gradient ID on a page

## [0.0.16] - 2026-12-31

Plan 08.

### Changed
- **One theme per project** (M3): the theme is chosen at build time from the ACF field or the slug, instead of at random per visit. A project page has about 120 elements and 13 KB of HTML (before: 920 and 66 KB)
- **Hero drawing** (H7): stars and their glows are cached images, the nebulae are repainted five times a second and the pixel ratio is limited to 1.5. About 2 gradients per frame instead of 377
- **Images** (M4): featured images from the WordPress host are resized to WebP during the build and served with the site. The privacy policy says so
- Images in project descriptions load lazily

### Fixed
- **Phones** (H8): the stars stay in place when the address bar changes the height. A resize moves the stars and no longer creates new ones
- The hero and the terminal stop drawing when they are off-screen

## [0.0.15] - 2026-12-31

Plan 07.

### Added
- **Terminal** (U5): buttons for `help`, `projects`, `contact` and `skills` below the input
- **Card content** (U2): facts on the about card, a grouped stack with short notes, a personal line and a "currently building" entry on the profile card
- **Design tokens** (U7, U8): colour roles (purple, cyan, gold, pink), three radii, two shadows and one blur

### Changed
- **Fonts** (M7): Inter and JetBrains Mono are bundled as variable fonts, so bold text is no longer faked
- **One stack list** (U2): the bento cards and the terminal read `src/lib/stack.ts`; AWS and GraphQL are no longer listed
- **Colours** (U7): project cards use four colours instead of ten; the core star, email links and contact button are gold
- **Phones** (U3, U4): the tabs sit in one scrollable row, card content is grouped and cards are less tall
- Less space below the terminal; blur is kept only where something shows through it

### Fixed
- **Slider** (U1): the decorative rings no longer squeeze the bento slider
- **Blur** (M8): the footer and language button are blurred again
- **Phone width** (M9): pages no longer scroll sideways
- **Split theme** (U6): feature text sits in its column
- The terminal output follows the language switch, and the email address no longer breaks apart

## [0.0.14] - 2026-12-31

Plan 06.

### Added
- **Reduced motion** (H9): the hero is a still picture that fades out, the bento switches with a short fade, project cards stay in place, smooth scrolling is off and no animation loops. Changes to the setting apply without a reload
- **Keyboard** (H10): the bento tabs work with Left, Right, Home and End, the arrows are buttons, a skip link leads to the content and focus is always visible
- **Checks**: axe tests for contrast and names on home, the project list and one project

### Changed
- **Readability** (H10): higher contrast for tabs, step numbers, arrows, hints and terminal text; bento text is at least 0.7rem
- Tap targets on phones are at least 44 px high (tabs, hero buttons, language button, legal links)

### Fixed
- Two project themes no longer nest a second `main` element
- Terminal output is announced by screen readers

## [0.0.13] - 2026-12-31

Plan 05.

### Added
- **Hero message** (H5): name and city, headline, offer line and buttons for projects and contact. The text fades out before the explosion
- **Link previews and search** (H5): description, canonical link, Open Graph and Twitter tags, `theme-color` and a 1200 × 630 preview image; project pages use their own text and image
- **Discoverability**: sitemap, `robots.txt`, JSON-LD on home and project pages, and a heading for the bento section
- **Icons** (L3): `favicon.ico` and `apple-touch-icon.png`

### Changed
- Page titles read "Page – Pro-Grammer"; the home page is "Pro-Grammer – Webentwicklung aus München"
- The "CODE" constellation sits higher, above the hero text
- The site address is set to `https://pro-grammer.dev` in `astro.config.mjs`
- The 404 page is marked `noindex`

### Fixed
- The scroll hint is German on German pages
- The `generator` meta tag no longer publishes the Astro version

## [0.0.12] - 2026-12-30

Plan 04, without the personal details. **The Impressum and privacy policy still contain placeholders.**

### Changed
- **Legal references** (C3): § 5 DDG and § 18 Abs. 2 MStV replace TMG and RStV; the liability paragraph now cites the Digital Services Act
- **Privacy policy** (C3): describes browser storage, images loaded from WordPress and YouTube/Vimeo embeds; no longer mentions a contact form
- The legal pages are rendered from `translations.ts`, so their text exists only once
- **Footer** (M11): number of projects, build date and commit hash replace the invented size and latency figures
- **Contact address** (L4): `PUBLIC_CONTACT_EMAIL` is used everywhere, with `kontakt@pro-grammer.dev` as the default

### Fixed
- **German texts** (M10): verb forms repaired, written in the first person throughout

## [0.0.11] - 2026-12-30

### Security
- **Terminal data** (H1): a project title can no longer close the script tag and run code on the home page
- **Project content** (H1, H4): HTML from WordPress is sanitized at build time. Iframes are kept only for YouTube and Vimeo
- **Links and images** (M12): only `http:` and `https:` addresses are accepted

### Changed
- **One data layer** (H4): `src/lib/api.ts` returns typed, cleaned projects; titles and excerpts are plain text. Adds `entities` and `sanitize-html`
- **API requests** (M6, L5): 15 s timeout and 2 retries; each project list page is requested once per build
- **The build now fails** if a page of the project list cannot be loaded, if there are no projects (override: `ALLOW_EMPTY_PROJECTS=1`), or if `PUBLIC_WP_API_URL` is missing
- A project without an excerpt gets one of at most 55 words from its content
- The README lists the security headers and WordPress settings to apply at the host

### Fixed
- **Special characters** (H4): titles such as `Tom & Jerry's App – v2` no longer show raw entity codes
- **Black project page** (H2): an unknown `theme_layout` falls back to a random theme and is named in the build log. The theme list lives in `src/lib/themes.ts`

## [0.0.10] - 2026-12-30

### Security
- **Astro 7** (C2, M1): upgraded from 6.4.8 to 7.5.4, which closes the critical AVIF image-optimization code execution advisory and the `sharp` advisories
- Remaining advisories: `domutils` and `css-what` come in through `svgo`, which only processes this repo's own SVGs at build time; the `esbuild` one affects the dev server on Windows only

### Changed
- **Node.js 22.23.4 or newer** is now required
- `compressHTML: true` keeps the Astro 6 whitespace rules, and `vite.build.cssTarget` keeps vendor prefixes for older browsers
- The test preview servers run with `--ignore-lock`, so they stay in the foreground

## [0.0.9] - 2026-12-30

### Security
- **Dev server** (C2): `pnpm dev` listens on localhost only; use `pnpm dev:lan` for testing on other devices
- **One lockfile** (M2): pnpm is the only package manager; `package-lock.json`, which pinned a vulnerable Vite, is removed

### Added
- **Tests and CI** (L8): mock WordPress API, Playwright tests and a GitHub Actions workflow. Findings not fixed yet are marked as expected failures
- `pnpm check` and `pnpm test` scripts
- `.env.example`, and a project README in place of the Astro starter text (L7)

### Changed
- **Dependencies** (M1): latest Astro 6; `@studio-freight/lenis` replaced by `lenis`; `@astrojs/node` removed; type checking tools moved to `devDependencies`

### Fixed
- The four `astro check` errors (L1)
- Stray `}` characters left after the stylesheet of the 404 page

## [0.0.8] - 2026-12-30

### Fixed
- **Bento scroll jump** (C1): switching bento tabs no longer resets the page to the top; removed the `height: 100%` rule on `html, body` that collapsed the document while GSAP Flip set `overflow: hidden`
- **Scroll restoration** (H6): the saved position is restored only on back/forward; links open at the top. The position is written once on `pagehide` instead of on every scroll event, and the related storage access is guarded
- **Loader fail-safe** (H3): the intro overlay is hidden unless an inline script enables it, and it releases itself after 4 s even if the main bundle never loads
- **Content without JavaScript** (H3): `.reveal` elements are hidden only while `html.js` is set, which is withdrawn if the reveal observer has not started after 4 s
- **Project back links** (L6): all 14 themes and the script fallback point to `/projects`

### Changed
- **Shorter intro** (U9): about 2 s instead of 3.8 s; click, key press, wheel or touch swipe skips it
- The intro is no longer replayed on hard reload; any reload still resets the bento step and saved scroll positions
- Visitors with reduced motion enabled no longer see the intro

## [0.0.7] - 2026-05-27

### Added
- **Dynamic Project Counter** (Phase 1): `SlidingBento` now accepts a `totalProjectCount` prop fed by the full `projects.length` from the WordPress API; a base-ten rounding formula (`Math.floor(n / 10) * 10`) converts the raw count into a rounded badge label (e.g. `30+`), replacing the previous hardcoded static placeholder
- **Slider Idle Wiggle** (Phase 2): physics-driven horizontal micro-interaction on `#sb-center-btn`; `initiateSliderIdleCue()` builds a looping GSAP timeline (`delay: 2s`, `repeatDelay: 7s`) that nudges right then snaps back with an elastic ease; launch is gated behind an `IntersectionObserver` so the 2-second countdown only starts once the bento section enters the viewport
- **Wiggle Teardown** (Phase 2): `killIdleWiggleCue()` permanently kills the timeline and disconnects the observer on first `pointerdown` contact with `#sb-toggle-track`, leaving zero residual animation state for the GSAP Draggable to contend with; also fires on any desktop→mobile breakpoint crossing via `handleViewportMutation`
- **Mobile Card Height** (Phase 3): `.orbit-card` inside `@media (max-width: 768px)` now enforces `min-height: 480px !important;`; the previous `min-height: 160px` floor on `.bento-card` has been removed (`min-height: unset`); `.card-content` gains `justify-content: space-between` to distribute text, badges, and links evenly across the expanded height without collisions

## [0.0.6] - 2026-05-27

### Added
- **Scroll Memory & Navigation Persistence** (Phase 1–3): full sessionStorage-based state sync across in-session navigation
- `SolarLoader`: sets `solarLoaderActive` flag in sessionStorage on load; clears it and calls `lenis.resize()` + `lenis.start()` inside a `requestAnimationFrame` after the animation ends, preventing Lenis from retaining a stale `limit=0` calculated while `overflow:hidden` was active
- `SolarLoader`: `onPageShow` guard — only calls `unlockScroll()` on bfcache restores (`event.persisted`), preventing premature CSS removal during the intro animation
- `SolarLoader`: hard reload (`Ctrl+Shift+R`) detection clears `sb-active-step` and all `scroll-pos-*` sessionStorage keys, resetting the site to its default state
- `SlidingBento`: `init()` reads `sb-active-step` from sessionStorage and restores the active layout, labels, and topic cards to the previously viewed step on back-navigation
- `SlidingBento`: `goToStep()` and `executeMobileTabSwitch()` both persist the active step index to `sessionStorage` on every transition
- `MainLayout`: Lenis `scroll` event listener records the current scroll offset under `scroll-pos-{pathname}` on every frame
- `MainLayout`: after Lenis initialises, restores the saved scroll position for navigations that bypassed the loader (soft nav / back-forward), skipping restoration when `solarLoaderActive` is set

### Fixed
- Scroll completely blocked after the SolarLoader animation on hard reload — root cause: Lenis measured `limit=0` while `overflow:hidden` was applied, then never recalculated; resolved with `lenis.resize()` post-repaint
- `pageshow` event incorrectly stripping `solar-loading` CSS mid-animation on initial page load

### Added
- Local Inter font via `@fontsource/inter` (DSGVO compliant, no external CDN)
- CSS custom properties for dark space theme (`--bg-dark`, `--text-main`, `--text-muted`, `--accent-blue`)
- Glassmorphism styling on ProjectCard component (`backdrop-filter: blur(20px)`)
- Footer component with Impressum/Datenschutz links
- B2B landing page funnel (Hero, Trust Bar, Value Propositions, Services, Featured Projects)
- CSS marquee trust bar for tech stack logos
- Impressum page (`/impressum`) with standard § 5 TMG scaffold
- Datenschutzerklärung page (`/datenschutz`) with full DSGVO privacy policy scaffold
- Dark mode scoping for WordPress content via `:global()` selectors

### Changed
- Landing page rewritten from portfolio to B2B akquise funnel
- Featured projects limited to top 2 on homepage
- Project cards updated with translucent glass effect and blue glow hover
- Project detail buttons restyled with glow/magnetic hover effects
- All hard-coded colors replaced with CSS variables
