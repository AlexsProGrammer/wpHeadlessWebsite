# Website Audit: Pro-Grammer (Astro + headless WordPress)

Date: 2026-12-30 · Commit: `b71ebb1` · No application code was changed.

## Summary

✅ marks findings confirmed as fixed on 2026-12-31 (version 0.0.20) by the type check, the browser tests or the code. An unmarked finding was not re-checked.

The visual concept is strong: the constellation hero, the solar loader and the project themes are memorable. The problems are mostly in the layer around it: one bug in the main navigation, fragile handling of WordPress data, and animations that run when they shouldn't.

| Severity | Count | Meaning |
| :-- | :-- | :-- |
| Critical | 3 | Fix before anything else, or before going live |
| High | 10 | Visitors notice it, or it is a real security or robustness gap |
| Medium | 13 | Quality, performance and maintainability |
| Low | 8 | Cleanup |
| UI | 9 polish items, 10 event ideas | Section 5 |

**If you only do five things:** fix the bento scroll jump (C1), update dependencies (C2), complete the Impressum (C3), escape the terminal data (H1), and add a real headline with a contact button to the hero (H5).

### How this was tested

- Read the full source except the bento and theme stylesheets, which were read in part and searched.
- Built a copy of the site against a **mock WordPress API** with deliberately awkward data.
- Ran it in headless Chrome at desktop and phone sizes.
- Ran `astro check`, `npm audit` and `pnpm audit`.

**Not tested:** your real WordPress instance, your live hosting and its headers, Firefox, Safari, and physical phones. Headless Chrome renders without a GPU, so this report gives script cost instead of FPS.

Findings are marked **[measured]** (reproduced in the browser or build) or **[code]** (found by reading).

---

## 1. Critical

### C1. Clicking a bento tab can throw the visitor back to the top of the page [measured] ✅ Done

**Where:** `src/layouts/MainLayout.astro:103-107`, triggered from `src/components/SlidingBento.astro:3665`

On desktop, clicking "Projekte" moved the page from scroll position 1980 to 0. It happened every time, with both real mouse input and scripted clicks.

**Cause:** GSAP Flip briefly sets `overflow: hidden` on `<body>` while it animates. Because `html, body` have `height: 100%`, the document shrinks to one screen and the browser resets the scroll. GSAP only does this when the body is exactly as wide or as tall as the browser window. Your hidden scrollbar makes that likely, but it depends on browser and OS, so you may not see it on your own machine.

**Fix:** remove the `html, body { height: 100%; min-height: 100% }` rule. `body` already has `min-height: 100dvh`. In a test build this alone fixed the jump. Downgrading GSAP to 3.15.0 or removing `absolute: true` did not.

### C2. The committed npm lockfile installs a dev server with a remote code execution hole [measured] ✅ Done

**Where:** `astro.config.mjs:9-11`, `package-lock.json`

- `package-lock.json` pins **Vite 7.3.1**. CVE-2026-140097 allows remote code execution in Vite 7.0.0 to 7.3.7 when the dev server is exposed to the network.
- `server.host: '0.0.0.0'` does exactly that. On a shared Wi-Fi, anyone could reach it.
- Your current local install came from pnpm and has the patched Vite 7.3.8, so **you are not exposed to this one right now**. Anyone running `npm install` or `npm ci` from the repo is.

**Fix:** remove the `host` setting and use `npm run dev -- --host` only when testing on a phone. Then update dependencies and keep one lockfile (M1, M2).

### C3. Impressum and Datenschutz still contain placeholders [code]

**Where:** `src/pages/impressum.astro`, `src/pages/datenschutz.astro`, and the same keys in `src/i18n/translations.ts`

Both pages show text such as `[Vor- und Nachname]`, `[Straße und Hausnummer]` and `[Hosting-Anbieter eintragen]`. A commercial site in Germany needs a complete Impressum, and missing details can lead to formal warnings (Abmahnungen). This is critical if the site is live, and a launch blocker otherwise.

The legal references are also outdated: § 5 TMG is now **§ 5 DDG**, and § 55 Abs. 2 RStV is now **§ 18 Abs. 2 MStV**. Please have the final text checked; this is not legal advice.

---

## 2. High

### H1. A project title can inject JavaScript into the home page [measured] ✅ Done

**Where:** `src/components/TerminalFooter.astro:73-78`

Project titles are written into a `<script>` tag with plain `JSON.stringify`. A title containing `</script><script>…` executed in the test, broke the terminal, and spilled raw JSON onto the page. It requires edit access to WordPress, so the realistic path is a compromised WordPress account or plugin.

**Fix:**

```astro
set:html={JSON.stringify(termData).replace(/</g, '\\u003c')}
```

Project content is also rendered as raw HTML (`set:html={project.content.rendered}`) in all 14 themes. That is normal for headless WordPress, but it means WordPress is fully trusted. Sanitize it at build time (for example with `sanitize-html`) and add a CSP (M5).

### H2. An unknown theme name produces a completely black project page [measured] ✅ Done

**Where:** `src/pages/projects/[slug].astro:56-71`

If the ACF field `theme_layout` has a typo or an old value, every theme stays hidden. The fail-safe in the script does not cover this case.

**Fix:** check the value against the list of known themes during the build, fall back to `random`, and log a warning.

### H3. If JavaScript fails or is slow, the home page stays black [measured]

**Where:** `src/components/SolarLoader.astro:8`, `src/layouts/MainLayout.astro:204-211`

- The loader is visible by default and only JavaScript removes it. With JavaScript off, visitors only ever see the black overlay.
- Its 7-second fallback lives in the same script, so it cannot help if that script fails to load.
- Returning visitors who already saw the intro still get the overlay for about 0.4 s on simulated slow 4G.
- `.reveal` elements, including the legal text and the footer, are also invisible without JavaScript.

**Fix:** hide the overlay by default. Show it from a small inline script in `<head>` that checks `sessionStorage`. Only apply the hidden `.reveal` state under an `html.js` class.

### H4. WordPress special characters appear as raw code [measured] ✅ Done

**Where:** theme titles, `SlidingBento.astro:31-39`, `TetrisBento.astro:24-26`, page `<title>`

A title such as `Tom & Jerry's App – v2` renders as `Tom &amp; Jerry&#8217;s App &#8211; v2`. WordPress converts apostrophes, dashes and quotes automatically, so ordinary German text will trigger this. `stripHtml` in `themes/types.ts` only decodes six entities.

**Fix:** decode once in `src/lib/api.js` with a proper library such as `entities`, so every component receives clean text.

### H5. The hero never says who you are or what you offer [measured]

**Where:** `src/components/SupernovaHero.astro:12-24`, `src/layouts/MainLayout.astro:25-32`

A new visitor sees "CODE", a star, and "scroll to ignite". There is no name, offer or button. For search engines and link previews, these are all missing:

- an `<h1>` on the home page
- a meta description
- Open Graph and Twitter tags, so shared links have no preview
- a canonical URL, sitemap and `robots.txt`

You already wrote the copy: `hero.typewriter` ("Ich baue digitale Erlebnisse, die haften bleiben.") and `hero.cta` exist in the translations but are not shown anywhere.

**Fix:** place the headline, one line about your offer and two buttons ("Projekte ansehen", "Kontakt") over the canvas. Add `description` and `image` props to `MainLayout`.

### H6. Links land in the middle of the page [measured]

**Where:** `src/layouts/MainLayout.astro:243-268`

The scroll position is stored per URL and restored on every visit, not only on back/forward. After scrolling to 900 px on `/projects`, a fresh link click to `/projects` opened at 900 px again.

**Fix:** only restore when `performance.getEntriesByType('navigation')[0].type === 'back_forward'`. Also save on `pagehide` instead of writing to `sessionStorage` on every scroll frame.

### H7. The hero animation is expensive [measured]

**Where:** `src/components/SupernovaHero.astro:557-883`

Each frame creates about **383 gradients** and takes about 2.6 to 3 ms of script time on a fast desktop, before any painting. With software rendering, the main thread was 100% busy at normal resolution. Expect phones and older laptops to drop frames.

**Fix, in order of benefit:**
1. Pre-render the star glow to a small off-screen canvas once per colour and use `drawImage`.
2. Draw the nebulae to their own canvas and refresh them a few times per second.
3. Limit the pixel ratio to 1.5.
4. Stop the loop completely when the hero is off-screen or the tab is hidden. Drawing already stops, but the loop keeps running. The terminal has a second permanent loop (`TerminalFooter.astro:540-544`).

### H8. The star field can reshuffle while scrolling on phones [measured in simulation] ✅ Done

**Where:** `src/components/SupernovaHero.astro:908-914`

Every resize regenerates all stars at random positions. Mobile browsers can fire a resize when the address bar hides. After a simulated 56 px height change, 0% of the bright stars were still in place, compared with 99.6% without a resize.

**Fix:** ignore height-only changes on touch devices, or store star positions as percentages and rescale them.

### H9. The reduced-motion setting is mostly ignored [measured] ✅ Done

**Where:** loader, hero, bento, tetris grid, most themes

With "reduce motion" enabled, the loader still plays and the canvas still animates. The loader and the falling cards are the kind of movement that can make sensitive visitors feel ill.

**Fix:** use `gsap.matchMedia()` for the GSAP animations, draw one static hero frame, skip the loader, and add a global CSS rule for the rest.

### H10. The main navigation is unusable by keyboard and hard to read [measured] ✅ Done

**Where:** `src/components/SlidingBento.astro:56-61, 511-531`

- The tabs, step numbers and drag knob are `<span>` and `<div>` elements. **None** of them can be reached with the keyboard.
- Contrast is far below the 4.5:1 guideline:

| Element | Contrast |
| :-- | :-- |
| Inactive tabs | 1.92 : 1 |
| Step numbers | 1.66 : 1 |
| Drag arrows | 1.49 : 1 |
| "navigieren" hint | 1.34 : 1 |
| Purple terminal prompt | 3.28 : 1 |

- Some text is only 0.48 to 0.55 rem, roughly 8 to 9 px.

**Fix:** use real `<button role="tab">` elements with arrow-key support, visible focus rings, a minimum of 0.7 rem, and at least 60% white for inactive labels.

---

## 3. Medium

### M1. Outdated dependencies [measured]

`npm audit` reports 27 vulnerable packages (2 critical, 18 high). `pnpm audit` reports 24 advisories (1 critical, 6 high). Most do not affect a static site at runtime:

- The critical Astro AVIF issue (fixed in 7.2.8) needs Astro image optimization, which this site does not use yet. **Update before adopting it (M4).**
- The `define:vars` script injection (fixed in 6.1.6) does apply to the version in `package-lock.json`, because `[slug].astro:62` uses that feature.
- `@astrojs/node` has several advisories and is **not used**. Remove it.
- `@studio-freight/lenis` is deprecated. Its replacement is `lenis`.

**Fix:** remove the unused adapter, move to `lenis`, update within Astro 6, then plan the Astro 7 upgrade as a separate step.

### M2. Two package managers with different versions [measured] ✅ Done

The committed npm lockfile has Astro 6.1.2, while your untracked pnpm lockfile has 6.4.8. `pnpm-workspace.yaml` still contains the placeholder text `set this to true or false`. Pick one, delete the other lockfile, and set `packageManager` in `package.json`.

### M3. Every project page ships all 14 themes [measured] ✅ Done

**Where:** `src/pages/projects/[slug].astro:90-133`

Each page has about 97 KB of HTML, 104 KB of CSS and 975 elements, and only one theme is visible. The content and the `<h1>` appear about 14 times, which is also poor for search engines.

**Fix:** choose the theme at build time from a hash of the slug and render only that one. Each project then has its own stable look. If you want to keep the per-visit surprise, generate the variants as separate pages.

### M4. Images are not optimized [code] ✅ Done

They load at full size directly from WordPress, without `width`/`height` (layout shift), responsive sizes or modern formats. Theme hero images also lack `fetchpriority`. In addition, every visitor's browser contacts your WordPress host.

**Fix:** after updating Astro, use `<Image>` with `image.remotePatterns` so images are optimized at build time and served from your own domain.

### M5. No security headers in the repo [code]

I found no CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy` or frame protection. They may exist at your host, so check there first. On the WordPress side, also check that `/wp-json/wp/v2/users` is closed, `xmlrpc.php` is off, and admin login uses 2FA.

### M6. WordPress problems can publish an empty or incomplete site [measured / code] ✅ Done

**Where:** `src/lib/api.js:55-92`, `src/pages/index.astro:12-16`

- If the API is down, the build fails. That is good, because the old site stays online.
- If the API returns an **empty list**, the build succeeds and publishes a site without projects. **[measured]**
- If page 2 or later of the project list fails, those projects silently disappear. **[code]**
- Requests have no timeout or retry. **[code]**

**Fix:** one `fetchJson` helper with timeout, retry and strict errors, plus a build failure on zero projects.

### M7. Only one font weight is loaded [measured]

**Where:** `src/layouts/MainLayout.astro:2`

Only Inter 400 is loaded, but the design uses 500 to 800. The browser fakes the bold, which makes headings look smeared. This is the **cheapest visual upgrade available**.

**Fix:** use `@fontsource-variable/inter` and preload the Latin file. Consider bundling JetBrains Mono, which is referenced but never loaded.

### M8. The glass effect is broken in three places [measured] ✅ Done

**Where:** `Footer.astro:42-43`, `LangToggle.astro:21-22`, `404.astro:37-38`

`--glass-blur` already contains `blur(40px) saturate(1.6)`, so `blur(var(--glass-blur))` is invalid and the browser ignores it. **Fix:** `backdrop-filter: var(--glass-blur)`.

### M9. Invisible tooltips widen the page on phones [measured]

**Where:** `src/components/decor/decor.css:66-93`

At 390 px, the page becomes 396 to 401 px wide, which can cause sideways wobble. Hiding the tooltips brings it back to 390. **Fix:** hide them under `@media (hover: none)`.

### M10. German texts were damaged by a search-and-replace [code]

**Where:** `src/i18n/translations.ts:14, 184-190, 209, 228, 230`

"wir" became "ich" without adjusting the verbs: "Ich hosten die Inhalte", "Wie erfassen ich Ihre Daten?", "können ich", "sind ich". JavaScript replaces the correct HTML with these versions, so German visitors see the broken ones, mostly on the legal pages.

### M11. Footer claims are not true [measured]

**Where:** `src/i18n/translations.ts:90-91, 318-319`

The footer says "0KB JS Shipped", but the home page loads about **88 KB of compressed JavaScript**. "14ms API Latency" is a fixed text. Technical customers check this. Show real values instead, for example the build date, commit hash or page weight computed at build time.

### M12. Links from WordPress are not validated [measured] ✅ Done

`github_url` and `download_url` go straight into `href`. A `javascript:` address was output unchanged. **Fix:** allow only `https:` and `http:`.

### M13. English exists only in the browser [code] ✅ Done

The HTML is always German and gets swapped by JavaScript, so search engines only index German and English visitors can see German first. The 404 page and page titles are never translated. **Fix:** use Astro's i18n routing with `/en/` pages and `hreflang`.

---

## 4. Low

- ✅ **L1. Type errors:** `astro check` reports 4 errors, including a stray `</style>` in `404.astro` and an unknown `smoothTouch` option in the terminal. Add the check to CI.
- ✅ **L2. Dead code:** about 80 unused CSS classes in `SlidingBento.astro` (4,031 lines), almost all CSS and the typewriter script in `index.astro`, and 30 unused translation keys. Split the bento into smaller files.
- ✅ **L3. Missing `favicon.ico`:** it is linked but does not exist, so it returns a 404.
- **L4. Two contact addresses:** `hello@pro-grammer.dev` in the bento, `kontakt@pro-grammer.dev` as the terminal default. Check that both work, or use one.
- **L5. Repeated API calls:** each project is fetched again by slug although the list already contains it. Pass it through `getStaticPaths` props.
- **L6. Dead anchor:** theme back links point to `/#projects`, which no longer exists. JavaScript hides this in normal use.
- ✅ **L7. README:** still starts with the Astro starter text and does not list the required environment variables. Add an `.env.example`.
- ✅ **L8. No tests or CI:** a small Playwright test (home, tab click, one project, 404) would have caught C1 and H2.

---

## 5. UI, artifacts and events

### 5.1 Polish

| # | Issue | Suggestion |
| :-- | :-- | :-- |
| U1 | **The slider track is squashed.** It is set to 48 px but renders at 22 px, so the 38 px knob sticks out. | A later rule (`SlidingBento.astro:3062`) turns the decorative rings from `absolute` to `relative`, so they take up the space. Exclude them from that rule and add `flex-shrink: 0`. |
| U2 | **Large empty areas in the bento cards**, especially "Stack" and "Profile". | Let content fill the height: group the stack by area, add a short "currently building" line, a photo or a short quote. |
| U3 | **Tall gaps between lines in the mobile cards.** | Replace `space-between` with grouped content and use the free space for a small illustration. |
| U4 | **Tabs wrap onto two lines on phones**, so "Projects" sits alone. | One horizontally scrollable row, or shorter labels. |
| U5 | **Terminal section** has about 260 px of empty space below it. | Reduce the margin and add clickable command chips (`help`, `projects`, `contact`). Many visitors will not type, especially on phones. |
| U6 | **Split-screen theme:** feature descriptions are squeezed into the 60 px number column (`ThemeSplitScreen.astro:320-353`). | Set `grid-column: 2` on the paragraph. |
| U7 | **Too many accent colours.** Cyan, purple, pink, green, orange and ten card colours compete. | Purple as the base, cyan for interaction, a warm "starlight" gold (`#ffd9a0`) as the human accent. Keep pink for rare events. |
| U8 | **Mixed corner radii, shadows and blur values.** | Three radii, two shadows and one blur level as tokens. Blur of 60 to 80 px costs a lot and is barely visible on dark backgrounds; 16 to 20 px is enough. |
| U9 | **Loader takes about 3.8 s.** | Shorten to about 2 s and let any click, key or scroll skip it. |

### 5.2 Bugs in the current artifacts

- **Shooting stars are almost never seen.** They have a 10% chance and fire 0.4 to 1 s after load, so on a first visit they finish behind the loader. **[code]**
- **Shooting stars fly slightly sideways.** Their angle is fixed while the path depends on the screen shape. For example, the angle is 30° while the path is 12° on a wide screen. Calculate it with `Math.atan2`. **[code]**
- **Floating icons all move in sync.** The delay calculation in `decor.css:132` is invalid, so every delay is 0 s. Set the delay in seconds from `CosmicDecor.astro`. **[measured]**
- **Rotating icons jump once per turn** if they start at an angle, because the animation always ends at 360°. Put the start angle on a wrapper element. **[code]**
- **Parallax icons lag behind the scroll** because of a 260 ms transition on `transform`. Remove `transform` from that transition. **[code]**
- **The UFO covers the footer text on phones.** Place it above the footer edge. **[measured]**

### 5.3 Better artwork

The icons are thin outlines with a single accent colour, so they look like UI icons rather than objects in space. One shared recipe would make them feel premium:

1. **One light source** from the top left, with a gradient body and a soft rim light.
2. **Three tones** per object (shadow, body, highlight) plus one accent.
3. **One small moving detail** per object, using only `transform` and `opacity`.
4. **Two sizes:** simple below 40 px, detailed above.

| Artifact | Improvement |
| :-- | :-- |
| **Astronaut** | Rounded suit and backpack, reflective visor showing a tiny star field, a curved tether, slow floating rotation. Waves on hover. |
| **Spaceship** | Your own small ship instead of a generic UFO: compact hull, lit cockpit with a tiny pilot, flickering engine and a fading particle trail. Reuse it as your signature on the site. |
| **UFO** | Keep it as a rare guest: glass dome with a small alien, lights running in sequence, a soft beam. |
| **Satellite / ISS** | Panels that catch the light every few seconds, one blinking beacon. |
| **Planets** | Shaded night side, thin atmosphere glow. Saturn's ring should pass behind and in front. |

### 5.4 Footer fly-by

Today a flat UFO slides past at almost constant height, once per session. Suggested sequence, about 5 seconds:

1. Engine glow appears at the left edge.
2. The ship enters on a **curved path** (GSAP `MotionPathPlugin`) and tilts into the curve.
3. Near the middle it slows down, and the pilot waves or the ship blinks its lights twice.
4. It accelerates out to the right and leaves a trail that fades over about a second.
5. The footer status briefly changes from "SYSTEM NOMINAL" to "Danke fürs Vorbeischauen 👋".

### 5.5 New events

**Rules so it stays pleasant:** one event at a time, at least 25 s apart, never while the visitor is typing or dragging, never over text or buttons, each at most once per session, and none with reduced motion. Build one small `event-director.ts` that enforces this for all events.

| # | Event | Trigger | What happens | Effort |
| :-- | :-- | :-- | :-- | :-- |
| 1 | **Greeting by time of day** | Page load | "Guten Abend. Schön, dass du da bist." in small type under the hero | S |
| 2 | **Thank-you fly-by** | Reaching the footer | See 5.4 | M |
| 3 | **Astronaut waves** | Hovering or tapping it | Waves with a small speech bubble: "Hi, ich bin Alex. Kaffee?" | S |
| 4 | **Message sent** | Clicking the contact link | A small paper rocket launches from the button | S |
| 5 | **Make a wish** | Clicking a shooting star | It bursts into sparks: "Wunsch registriert ✨" | S |
| 6 | **Welcome back** | Second visit | The terminal greets with "Willkommen zurück, Commander." (`localStorage`, mention it in the privacy policy) | S |
| 7 | **Munich sky** | Always | Hero colour follows the time in Munich: warmer at dusk, deeper at night | M |
| 8 | **Your own constellation** | Clicking empty sky in the hero | Clicked stars connect with lines and fade after a while | M |
| 9 | **Curious satellite** | 40 s without input | A satellite drifts in, turns its dish towards the cursor, pings and leaves | M |
| 10 | **Hidden commands** | Terminal | `coffee`, `launch`, `whoami`, `sudo hire alex` with small animations | S |

**Start with 1, 2, 3 and 10.** They take little work and add the most personality. The strongest human signal is still a real one: a photo, your first name and one honest sentence about how you work.

---

## 6. Suggested order

| Phase | Items | Result |
| :-- | :-- | :-- |
| **1. Safe and correct** | C1, C2, C3, H1, H2, H4, H6, M10, M12 | No visible bugs, no known serious holes. Mostly small changes. |
| **2. Convinces customers** | H3, H5, H10, M7, M8, M9, M11, U1 to U6 | Clear message, sharp text, usable on every device |
| **3. Fast and smooth** | H7, H8, H9, M1 to M6 | Smooth animations, small pages, stable builds |
| **4. Personality** | 5.2 to 5.5, U7 to U9 | New artwork, event director, fly-by |
| **5. Long term** | M13, L1 to L8 | English pages, tests, cleanup |

Do phase 3 before phase 4: new animations are only enjoyable once the hero stops using most of the frame budget.
