// Behaviour of the sliding bento: tabs, arrows, the draggable knob and the flip.
import { gsap } from "gsap";
import { Draggable } from "gsap/Draggable";
import { Flip } from "gsap/Flip";
import { prefersReducedMotion, onMotionChange } from "../../lib/motion";

gsap.registerPlugin(Draggable, Flip);

/* ─────────────────────────────────────────────────────────
   CONFIG
───────────────────────────────────────────────────────── */
const STEPS = 4;
const LAYOUT_CLASSES = ["layout-0", "layout-1", "layout-2", "layout-3"] as const;

/* ─────────────────────────────────────────────────────────
   DOM REFS
───────────────────────────────────────────────────────── */
let container:   HTMLElement | null = null;
let centerBtn:   HTMLElement | null = null;
let centerTopic: HTMLElement | null = null;
let topics:      string[]           = [];
let catEls:      HTMLElement[]      = [];
let orbitCards:  HTMLElement[]      = [];
let activeDraggable: Draggable | null = null;
let idleWiggleTimeline: gsap.core.Timeline | null = null;
let idleWiggleObserver: IntersectionObserver | null = null;

/* ─────────────────────────────────────────────────────────
   STATE
───────────────────────────────────────────────────────── */
let step = 0;
let isTransitioning = false;

/* ─────────────────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────────────────── */
function mod(n: number, m: number) { return ((n % m) + m) % m; }

/** The topic of the last visit. Anything but a whole number from 0 to 3 gives the first one. */
function readStep(): number {
  const saved = Number(sessionStorage.getItem("sb-active-step"));
  return Number.isInteger(saved) && saved >= 0 && saved < STEPS ? saved : 0;
}

/* ─────────────────────────────────────────────────────────
   CONTENT RENDERING — Per-topic custom renderers
───────────────────────────────────────────────────────── */
function setGlow(orbitCard: HTMLElement | null, color?: string) {
  if (!orbitCard) return;
  orbitCard.classList.remove("glow-purple", "glow-cyan", "glow-magenta");
  if (color) orbitCard.classList.add(`glow-${color}`);
}

function populateTopicCards(topicIndex: number) {
  // Glow colors per step per orbit card: glowMatrix[step][orbitIdx]
  const glowMatrix = [
    ["purple", "cyan",    "cyan",    "purple"],   // step 0: About Me
    ["purple", "cyan",    "purple",  "magenta"],  // step 1: Origin
    ["magenta", "purple", "cyan",    "cyan"],     // step 2: Services
    ["purple", "cyan",    "magenta", "purple"],   // step 3: Projects
  ] as const;
  for (let orbitIdx = 0; orbitIdx < 4; orbitIdx++) {
    const card = orbitCards[orbitIdx];
    if (!card) continue;
    setGlow(card, glowMatrix[topicIndex]?.[orbitIdx]);
    const face = card.querySelector<HTMLElement>(".card-face:not(.card-face-back)");
    if (!face) continue;
    face.querySelectorAll<HTMLElement>(".topic-content").forEach(tc => {
      tc.classList.toggle("is-active", tc.dataset.step === String(topicIndex));
    });
  }
}

/* ─────────────────────────────────────────────────────────
   LABELS
───────────────────────────────────────────────────────── */
/** Scrolls the tab row, never the page, so that the tab is in view. */
function revealTab(tab: HTMLElement | undefined): void {
  const row = tab?.parentElement;
  if (!tab || !row || row.scrollWidth <= row.clientWidth) return;
  const rowBox = row.getBoundingClientRect();
  const tabBox = tab.getBoundingClientRect();
  const offset = tabBox.left + tabBox.width / 2 - (rowBox.left + rowBox.width / 2);
  row.scrollBy({ left: offset, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

function updateLabels(targetStep?: number) {
  const s = targetStep ?? step;
  catEls.forEach((el, i) => {
    el.classList.toggle("cat-label--active", i === s);
    el.setAttribute("aria-selected", String(i === s));
    el.tabIndex = i === s ? 0 : -1;
  });
  container?.setAttribute("aria-labelledby", `sb-cat-${s}`);
  revealTab(catEls[s]);
  if (centerTopic) centerTopic.textContent = topics[s];

  // Update step indicator active state
  const stepIndicator = document.getElementById("sb-step-indicator");
  if (stepIndicator) {
    stepIndicator.querySelectorAll(".step-num").forEach(el => {
      const idx = parseInt(el.getAttribute("data-step") ?? "-1", 10);
      el.classList.toggle("step-num--active", idx === s);
    });
    const lines = stepIndicator.querySelectorAll<HTMLElement>(".step-line-fill");
    lines.forEach((fill, i) => {
      fill.style.transform = i < s ? "scaleX(1)" : "scaleX(0)";
    });
  }
}

/* ─────────────────────────────────────────────────────────
   GO TO STEP — Flip reposition + opacity content swap
───────────────────────────────────────────────────────── */
async function goToStep(targetStep: number) {
  if (!container || isTransitioning || targetStep === step) return;
  isTransitioning = true;
  container.classList.add("is-transitioning");

  // 1. Clone target step's topic-content into each back face for the flip reveal
  for (let orbitIdx = 0; orbitIdx < 4; orbitIdx++) {
    const frontFace = orbitCards[orbitIdx]?.querySelector<HTMLElement>(".card-face:not(.card-face-back)");
    const backFace  = orbitCards[orbitIdx]?.querySelector<HTMLElement>(".card-face-back");
    if (!frontFace || !backFace) continue;
    backFace.innerHTML = "";
    const targetTC = frontFace.querySelector<HTMLElement>(`.topic-content[data-step="${targetStep}"]`);
    if (targetTC) {
      const clone = targetTC.cloneNode(true) as HTMLElement;
      clone.classList.add("is-active");
      backFace.appendChild(clone);
    }
  }

  // 2. Capture Flip state BEFORE layout change
  const state = Flip.getState(orbitCards);

  // 3. Swap layout class (moves grid positions)
  LAYOUT_CLASSES.forEach(cls => container!.classList.remove(cls));
  container!.classList.add(LAYOUT_CLASSES[targetStep]);

  // 4. Flip position animation + 3D rotateY flip run IN PARALLEL
  const inners = orbitCards
    .map(c => c.querySelector<HTMLElement>(".card-inner"))
    .filter(Boolean) as HTMLElement[];

  // Position movement via Flip (absolute: true prevents grid reflow jump)
  const flipMoveDone = new Promise<void>(resolve => {
    Flip.from(state, {
      duration: 0.85,
      ease: "power3.inOut",
      absolute: true,
      stagger: 0.04,
      onComplete: resolve,
    });
  });

  // 3D flip rotation (runs simultaneously — matched easing & stagger for lockstep)
  const flipRotateDone = new Promise<void>(resolve => {
    gsap.to(inners, {
      rotateY: 180,
      duration: 0.85,
      ease: "power3.inOut",
      stagger: 0.04,
      onUpdate() {
        // At 90° midpoint, fully deload old front face from render tree
        // so it cannot interfere with back-face content layout
        inners.forEach(inner => {
          const rotY = gsap.getProperty(inner, "rotateY") as number;
          const front = inner.querySelector<HTMLElement>(".card-face:not(.card-face-back)");
          if (front) {
            front.style.display = rotY >= 88 ? "none" : "";
          }
        });
      },
      onComplete: resolve,
    });
  });

  // 5. Update step + labels immediately (non-blocking)
  step = targetStep;
  sessionStorage.setItem("sb-active-step", String(targetStep));
  updateLabels(targetStep);
  if (centerTopic) {
    gsap.to(centerTopic, {
      opacity: 0,
      duration: 0.12,
      onComplete() {
        if (centerTopic) {
          centerTopic.textContent = topics[targetStep];
          gsap.to(centerTopic, { opacity: 1, duration: 0.2 });
        }
      },
    });
  }

  // 6. Wait for BOTH animations to finish before cleanup
  await Promise.all([flipMoveDone, flipRotateDone]);

  // Cleanup: batch all DOM mutations in a single rAF for atomic repaint
  await new Promise<void>(resolve => {
    requestAnimationFrame(() => {
      // Restore front faces from display:none
      inners.forEach(inner => {
        const front = inner.querySelector<HTMLElement>(".card-face:not(.card-face-back)");
        if (front) front.style.display = "";
      });
      // Activate target step on front faces + update glows, clear back faces
      orbitCards.forEach(card => {
        const backFace = card.querySelector<HTMLElement>(".card-face-back");
        if (backFace) backFace.innerHTML = "";
      });
      populateTopicCards(targetStep);
      // Clear ALL residual GSAP inline styles to prevent 1-frame layout snap
      gsap.set(orbitCards, { clearProps: "position,top,left,width,height,margin,padding,transform,zIndex,opacity" });
      gsap.set(inners, { rotateY: 0 });
      // Force synchronous reflow so grid recalculates before next paint
      void container!.offsetHeight;
      // Clear any residual inline styles on faces
      inners.forEach(inner => {
        const front = inner.querySelector<HTMLElement>(".card-face:not(.card-face-back)");
        if (front) {
          front.style.display = "";
          front.style.opacity = "";
        }
      });
      container!.classList.remove("is-transitioning");
      isTransitioning = false;
      resolve();
    });
  });
}

/* ─────────────────────────────────────────────────────────
   CENTER BUTTON DRAGGABLE
───────────────────────────────────────────────────────── */
function setupCenterBtn() {
  if (!centerBtn) return;
  if (activeDraggable) { activeDraggable.kill(); activeDraggable = null; }

  const track = document.getElementById("sb-toggle-track");
  if (!track) return;
  const trackW = track.offsetWidth;
  const thumbW = centerBtn.offsetWidth;
  const travel = (trackW - thumbW) / 2 - 4;
  const THRESHOLD = travel * 0.4;

  const arrowLeft = document.getElementById("sb-arrow-left");
  const arrowRight = document.getElementById("sb-arrow-right");

  activeDraggable = Draggable.create(centerBtn, {
    type: "x",
    inertia: false,
    cursor: "grab",
    activeCursor: "grabbing",
    zIndexBoost: false,
    bounds: { minX: -travel, maxX: travel },

    onDrag() {
      const x = gsap.getProperty(centerBtn, "x") as number;
      const pct = Math.abs(x) / travel;
      gsap.set(centerBtn, { scale: 1 - pct * 0.06 });

      // Dynamic arrow glow proportional to drag distance
      if (x < 0 && arrowLeft) {
        const pctLeft = Math.min(Math.abs(x) / travel, 1);
        gsap.set(arrowLeft, { color: `rgba(255,255,255,${(0.6 + pctLeft * 0.4).toFixed(2)})`, textShadow: `0 0 ${Math.round(pctLeft * 10)}px rgba(168,85,247,${(pctLeft * 0.4).toFixed(2)})` });
        if (arrowRight) gsap.set(arrowRight, { color: 'rgba(255,255,255,0.6)', textShadow: 'none' });
      } else if (x > 0 && arrowRight) {
        const pctRight = Math.min(x / travel, 1);
        gsap.set(arrowRight, { color: `rgba(255,255,255,${(0.6 + pctRight * 0.4).toFixed(2)})`, textShadow: `0 0 ${Math.round(pctRight * 10)}px rgba(168,85,247,${(pctRight * 0.4).toFixed(2)})` });
        if (arrowLeft) gsap.set(arrowLeft, { color: 'rgba(255,255,255,0.6)', textShadow: 'none' });
      }
    },

    onRelease() {
      const x = gsap.getProperty(centerBtn, "x") as number;
      gsap.to(centerBtn, {
        x: 0,
        scale: 1,
        duration: prefersReducedMotion() ? 0 : 0.85,
        ease: "elastic.out(1, 0.28)",
      });

      // Reset arrow glow
      if (arrowLeft)  gsap.to(arrowLeft,  { color: 'rgba(255,255,255,0.6)', textShadow: 'none', duration: 0.4 });
      if (arrowRight) gsap.to(arrowRight, { color: 'rgba(255,255,255,0.6)', textShadow: 'none', duration: 0.4 });

      if (x > THRESHOLD) goToStep(mod(step + 1, STEPS));
      else if (x < -THRESHOLD) goToStep(mod(step - 1, STEPS));
    },
  })[0];
}

/* ─────────────────────────────────────────────────────────
   IDLE WIGGLE CUE — Physics micro-interaction on center knob
───────────────────────────────────────────────────────── */
function initiateSliderIdleCue(): void {
  if (!centerBtn || prefersReducedMotion()) return;
  const section = document.getElementById("leistungen") ?? container;
  if (!section) return;
  idleWiggleObserver = new IntersectionObserver((entries, obs) => {
    if (!entries[0]?.isIntersecting) return;
    obs.disconnect();
    idleWiggleObserver = null;
    idleWiggleTimeline = gsap.timeline({ repeat: -1, delay: 2.0, repeatDelay: 7.0 })
      .to(centerBtn!, { x: 6,  duration: 0.1,  ease: "sine.inOut" })
      .to(centerBtn!, { x: -6, duration: 0.15, ease: "sine.inOut" })
      .to(centerBtn!, { x: 0,  duration: 0.5,  ease: "elastic.out(1, 0.4)" });
  }, { threshold: 0.3 });
  idleWiggleObserver.observe(section);
}

function killIdleWiggleCue(): void {
  if (idleWiggleObserver) {
    idleWiggleObserver.disconnect();
    idleWiggleObserver = null;
  }
  if (!idleWiggleTimeline) return;
  idleWiggleTimeline.kill();
  idleWiggleTimeline = null;
  if (centerBtn) gsap.set(centerBtn, { x: 0 });
  const track = document.getElementById("sb-toggle-track");
  if (track) track.removeEventListener("pointerdown", killIdleWiggleCue);
}

/* ─────────────────────────────────────────────────────────
   ENTRY ANIMATION
───────────────────────────────────────────────────────── */
function playEntryAnimation() {
  const cards = container?.querySelectorAll<HTMLElement>(".bento-card, .card-center");
  if (!cards || prefersReducedMotion()) return;
  gsap.from(Array.from(cards), {
    opacity: 0,
    y: 18,
    duration: 0.65,
    ease: "power3.out",
    stagger: { from: "center", amount: 0.45 },
    clearProps: "transform,opacity",
  });
}

/* ─────────────────────────────────────────────────────────
   FADE SWITCH — mobile, and desktop with reduced motion
───────────────────────────────────────────────────────── */
function fadeToStep(targetStep: number): void {
  if (targetStep === step) return;

  // Step 3.3 — update state + navigation pills
  step = targetStep;
  sessionStorage.setItem("sb-active-step", String(targetStep));
  updateLabels(targetStep);

  // Step 3.4 — fade out active sub-contents, swap .is-active, fade back in
  const activeContents = orbitCards.flatMap(card =>
    Array.from(card.querySelectorAll<HTMLElement>(".topic-content.is-active"))
  );
  gsap.to(activeContents, {
    opacity: 0,
    duration: 0.15,
    onComplete: () => {
      // The desktop grid and glows depend on the step, too.
      LAYOUT_CLASSES.forEach(cls => container?.classList.remove(cls));
      container?.classList.add(LAYOUT_CLASSES[targetStep]);
      populateTopicCards(targetStep);
      orbitCards.forEach(card => {
        card.querySelectorAll<HTMLElement>(".topic-content").forEach(tc => {
          tc.classList.toggle("is-active", tc.dataset.step === String(targetStep));
        });
      });
      const nextContents = orbitCards.flatMap(card =>
        Array.from(card.querySelectorAll<HTMLElement>(".topic-content.is-active"))
      );
      gsap.to(nextContents, { opacity: 1, duration: 0.15 });
    },
  });

  // Step 3.5 — smooth scroll back to card 1
  if (container) {
    container.scrollTo({ left: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }
}

/* ─────────────────────────────────────────────────────────
   VIEWPORT MUTATION HANDLER — Phase 4 · Phase 2
   Tied to a MediaQueryList change event (not a resize
   listener) so it fires only on actual breakpoint crossings,
   preventing layout thrashing from mobile address-bar flicker.
───────────────────────────────────────────────────────── */
function handleViewportMutation(e: MediaQueryListEvent): void {
  if (e.matches) {
    // ── Desktop → Mobile: kill Draggable + idle wiggle, purge all GSAP inline styles ──
    if (activeDraggable) { activeDraggable.kill(); activeDraggable = null; }
    killIdleWiggleCue();
    gsap.set(orbitCards, { clearProps: "all" });
    if (container) gsap.set(container, { clearProps: "all" });
    if (centerBtn) gsap.set(centerBtn, { clearProps: "all" });
  } else {
    // ── Mobile → Desktop: reconstruct Draggable + idle wiggle + re-render layout state ──
    populateTopicCards(step);
    updateLabels(step);
    requestAnimationFrame(() => {
      setupCenterBtn();
      initiateSliderIdleCue();
      const track = document.getElementById("sb-toggle-track");
      if (track) track.addEventListener("pointerdown", killIdleWiggleCue);
      playEntryAnimation();
    });
  }
}

/* ─────────────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────────────── */
function init() {
  container   = document.getElementById("sb-bento-container");
  centerBtn   = document.getElementById("sb-center-btn");
  centerTopic = document.getElementById("sb-center-topic");
  topics      = JSON.parse(centerTopic?.dataset.topics ?? "[]");
  catEls      = [0, 1, 2, 3]
    .map(i => document.getElementById(`sb-cat-${i}`)!)
    .filter(Boolean) as HTMLElement[];
  orbitCards  = [0, 1, 2, 3]
    .map(i => document.getElementById(`sb-orbit-${i}`)!)
    .filter(Boolean) as HTMLElement[];

  if (!container || !centerBtn || orbitCards.length < 4) return;

  // Step 2.2 — environment detection (DSGVO-safe: runs locally, no telemetry)
  const mobileQuery = window.matchMedia("(max-width: 768px)");
  mobileQuery.addEventListener("change", handleViewportMutation);

  step = readStep();
  LAYOUT_CLASSES.forEach(cls => container!.classList.remove(cls));
  container.classList.add(LAYOUT_CLASSES[step]);

  populateTopicCards(step);
  updateLabels(step);

  requestAnimationFrame(() => {
    // Step 2.3 — desktop-only: GSAP Draggable + idle wiggle + orbital entry animation
    if (!mobileQuery.matches) {
      setupCenterBtn();
      initiateSliderIdleCue();
      const track = document.getElementById("sb-toggle-track");
      if (track) track.addEventListener("pointerdown", killIdleWiggleCue);
      playEntryAnimation();
    } else {
      // Step 2.4 — mobile: scrub any GSAP inline styles left from orientation flips
      gsap.set(orbitCards, { clearProps: "all" });
    }
  });

  // Tabs and arrows share one way to change the topic. It reports false while
  // a flip is still running, so focus never moves ahead of the content.
  const select = (i: number): boolean => {
    if (isTransitioning) return false;
    if (mobileQuery.matches || prefersReducedMotion()) fadeToStep(i);
    else goToStep(i);
    return true;
  };

  catEls.forEach((el, i) => {
    el.addEventListener("click", () => select(i));
    el.addEventListener("keydown", (e) => {
      const target = {
        ArrowLeft: mod(i - 1, STEPS),
        ArrowRight: mod(i + 1, STEPS),
        Home: 0,
        End: STEPS - 1,
      }[e.key];
      if (target === undefined) return;
      e.preventDefault();
      if (select(target)) catEls[target].focus();
    });
  });

  document.getElementById("sb-arrow-left")?.addEventListener("click", () => select(mod(step - 1, STEPS)));
  document.getElementById("sb-arrow-right")?.addEventListener("click", () => select(mod(step + 1, STEPS)));

  // Click step indicator numbers → jump to that step
  const stepNums = document.querySelectorAll<HTMLElement>("#sb-step-indicator .step-num");
  stepNums.forEach(el => {
    el.addEventListener("click", () => {
      const idx = parseInt(el.getAttribute("data-step") ?? "-1", 10);
      if (idx >= 0 && idx < STEPS) select(idx);
    });
  });

  onMotionChange((reduced) => {
    if (reduced) killIdleWiggleCue();
    else if (!mobileQuery.matches) initiateSliderIdleCue();
  });
}

/* ─────────────────────────────────────────────────────────
   BOOT
───────────────────────────────────────────────────────── */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
