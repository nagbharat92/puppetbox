import { createFoliagePlayback } from './living-assets.js';

// All coordinates are in the physical 3400 × 3400 desk stage.
export const lightDirection = Object.freeze({ x: 0.53, y: 0.85 });

// Project the window onto the desk. The same transform locates its sunlight
// and mullions, so their edges stay aligned in every camera view.
const projection = 'matrix(1 .4 .175 1 1050 480)';

export function createDeskLight(host) {
  host.innerHTML = `
    <svg class="light-layer light-ambient" viewBox="0 0 3400 3400">
      <path fill="#b8c0ca" opacity=".012" d="M0 0H3400V3400H0Z"/>
    </svg>
    <div class="sun-treatment"></div>
    <svg class="light-layer light-sun" viewBox="0 0 3400 3400">
      <defs>
        <linearGradient id="window-daylight" gradientUnits="userSpaceOnUse" x1="80" y1="40" x2="1160" y2="1260">
          <stop stop-color="#ffd392" stop-opacity=".20"/>
          <stop offset=".42" stop-color="#ffdca4" stop-opacity=".14"/>
          <stop offset=".8" stop-color="#ffe4bc" stop-opacity=".075"/>
          <stop offset="1" stop-color="#ffe4bc" stop-opacity=".02"/>
        </linearGradient>
        <filter id="sun-edge" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1650" height="1700">
          <feGaussianBlur stdDeviation="28"/>
        </filter>
      </defs>
      <g transform="${projection}">
        <path d="M0 0H1450V1270H0Z" fill="url(#window-daylight)" filter="url(#sun-edge)"/>
      </g>
    </svg>
    <svg class="light-layer light-environment" viewBox="0 0 3400 3400">
      <defs>
        <filter id="window-soft" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1650" height="1700">
          <feGaussianBlur stdDeviation="19"/>
        </filter>
        <filter id="window-core" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1650" height="1700">
          <feGaussianBlur stdDeviation="6"/>
        </filter>
      </defs>
      <g transform="${projection}" fill="#657185">
        <g opacity=".29" filter="url(#window-soft)">
          <path d="M735 0H800V1270H735Z"/>
          <path d="M0 730H1450V820H0Z"/>
        </g>
        <g opacity=".11" filter="url(#window-core)">
          <path d="M745 0H790V1270H745Z"/>
          <path d="M0 744H1450V806H0Z"/>
        </g>
      </g>
    </svg>
  `;
  // Grade only the direct-light footprint. The same projection and mullion
  // coordinates keep the treatment out of the shaded window bars.
  const treatmentMask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3400 3400">
    <defs>
      <linearGradient id="weight" gradientUnits="userSpaceOnUse" x1="80" y1="40" x2="1160" y2="1260">
        <stop stop-color="white"/>
        <stop offset=".55" stop-color="white" stop-opacity=".95"/>
        <stop offset="1" stop-color="white" stop-opacity=".55"/>
      </linearGradient>
      <filter id="edge" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1650" height="1700">
        <feGaussianBlur stdDeviation="28"/>
      </filter>
      <filter id="bars" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1650" height="1700">
        <feGaussianBlur stdDeviation="19"/>
      </filter>
      <mask id="open" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1650" height="1700">
        <path fill="white" d="M-100 -100H1550V1600H-100Z"/>
        <g fill="black" filter="url(#bars)">
          <path d="M735 0H800V1270H735Z M0 730H1450V820H0Z"/>
        </g>
      </mask>
    </defs>
    <g transform="${projection}">
      <g mask="url(#open)"><path fill="url(#weight)" filter="url(#edge)" d="M0 0H1450V1270H0Z"/></g>
    </g>
  </svg>`;
  host.querySelector('.sun-treatment').style.maskImage =
    `url("data:image/svg+xml,${encodeURIComponent(treatmentMask)}")`;
  return createFoliagePlayback(host);
}
