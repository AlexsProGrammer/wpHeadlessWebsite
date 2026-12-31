/** The site's own small ship, seen from the side and flying to the right. */
export const shipSvg = `
<svg viewBox="0 0 96 48" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="ship-hull" gradientUnits="userSpaceOnUse" x1="30" y1="8" x2="60" y2="44">
      <stop offset="0" stop-color="#fff"/>
      <stop offset=".5" stop-color="#b8bedd"/>
      <stop offset="1" stop-color="#565b8c"/>
    </linearGradient>
  </defs>
  <g class="ship-flame">
    <path d="M19 22C10 22 6 26 1 28c5 1 10 6 18 5z" fill="#ffd9a0"/>
    <path d="M19 25c-5 0-7 2-10 3 3 1 5 3 10 2z" fill="#fff"/>
  </g>
  <path d="M26 20L18 7h11l15 12z" fill="#565b8c"/>
  <path d="M20 20q22-10 48-4 18 5 26 13-10 8-34 9-24 1-40-5z" fill="url(#ship-hull)"/>
  <path d="M38 33L26 45h13l19-12z" fill="#565b8c"/>
  <rect x="16" y="21" width="7" height="13" rx="2" fill="#2b2d55"/>
  <path d="M50 17q10-13 24-1l3 5q-14 4-28 0z" fill="#1b1a44" stroke="#ffd9a0" stroke-width="1.2"/>
  <circle cx="61" cy="16" r="4" fill="#e8eaf8"/>
  <ellipse cx="62.5" cy="16" rx="2.3" ry="2" fill="#37357a"/>
  <path class="ship-arm" d="M65 21l5-6" stroke="#e8eaf8" stroke-width="2.4" stroke-linecap="round"/>
  <g class="ship-windows" fill="#00f0ff">
    <circle cx="35" cy="26" r="2.6"/><circle cx="45" cy="27" r="2.6"/>
  </g>
  <path d="M32 36q28 5 52-5" stroke="#00f0ff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
</svg>`;
