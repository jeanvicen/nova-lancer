// Renders the app icons (icons/*.png) from the SVG below with Playwright's Chromium. Only needed when the design changes.
//   node tools/icons.mjs     (needs Playwright; not a dependency of the game build)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'icons');
// k: scale of the ship (a maskable icon keeps everything inside the central 80 %), r: corner radius
const svg = (k, r) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d2a"/><stop offset=".6" stop-color="#1d3f94"/><stop offset="1" stop-color="#ff8a3a"/></linearGradient>
<radialGradient id="sun" cx=".5" cy="1" r=".75"><stop offset="0" stop-color="#fff2c4"/><stop offset=".3" stop-color="#ffb04a" stop-opacity=".9"/><stop offset="1" stop-color="#ff7a1e" stop-opacity="0"/></radialGradient>
<linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b7c8e4"/></linearGradient>
<linearGradient id="blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a94ff"/><stop offset="1" stop-color="#1b4fd8"/></linearGradient>
<linearGradient id="fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8fbff"/><stop offset=".4" stop-color="#6fd0ff"/><stop offset="1" stop-color="#6fd0ff" stop-opacity="0"/></linearGradient></defs>
<rect width="512" height="512" rx="${r}" fill="url(#sky)"/><rect width="512" height="512" rx="${r}" fill="url(#sun)"/>
<g fill="#fff"><circle cx="92" cy="104" r="4"/><circle cx="420" cy="86" r="5"/><circle cx="140" cy="54" r="3"/><circle cx="386" cy="168" r="3"/><circle cx="60" cy="214" r="3"/><circle cx="458" cy="246" r="4"/></g>
<g transform="translate(256 256) scale(${k}) translate(-256 -256)" stroke="#0a1634" stroke-width="7" stroke-linejoin="round">
<path d="M222 372 L238 498 L254 372 Z M258 372 L274 498 L290 372 Z" fill="url(#fire)" stroke="none"/>
<path d="M256 214 L464 372 L470 408 L300 372 L212 372 L42 408 L48 372 Z" fill="url(#hull)"/>
<path d="M280 236 L464 372 L468 396 L286 290 Z M232 236 L48 372 L44 396 L226 290 Z" fill="url(#blue)"/>
<path d="M256 34 C280 110 296 210 292 372 L276 392 H236 L220 372 C216 210 232 110 256 34 Z" fill="url(#hull)"/>
<path d="M256 150 C270 180 274 214 270 248 H242 C238 214 242 180 256 150 Z" fill="#0d2f58"/>
<path d="M298 330 L330 414 L308 404 L290 368 Z M214 330 L182 414 L204 404 L222 368 Z" fill="#ff7a1e"/></g></svg>`;

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [name, size, k, r] of [['icon-192', 192, 0.86, 96], ['icon-512', 512, 0.86, 96], ['maskable-512', 512, 0.64, 0], ['apple-touch-icon', 180, 0.8, 0]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}</style>${svg(k, r)}`);
  await page.screenshot({ path: path.join(out, name + '.png'), omitBackground: true });
  await page.close();
}
await browser.close();
