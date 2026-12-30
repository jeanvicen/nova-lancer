// "Instalar no celular": Chrome/Edge/Samsung hand us a real install prompt; iPhone Safari and anything else get
// the manual steps. The entry disappears once the game runs as an installed app.
import { MENU_CB, openSub } from './hud.js';

const $ = (id) => document.getElementById(id);
export const standalone = () => window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isMobile = () => isIOS() || /Android/i.test(navigator.userAgent);

let prompt = null;
function refresh() { $('mi-install').hidden = standalone() || !(prompt || isMobile()); }

export function initInstall() {
  prompt = window.__installPrompt || null;   // the event can fire before this script has run (see tools/build.mjs)
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; refresh(); });
  window.addEventListener('appinstalled', () => { prompt = null; $('mi-install').hidden = true; });
  MENU_CB.install = async () => {
    if (prompt) {
      const p = prompt;
      prompt = null;   // a prompt can only be shown once
      try { await p.prompt(); if ((await p.userChoice).outcome !== 'accepted') refresh(); return; } catch (e) { /* fall through to the manual steps */ }
    }
    const kind = location.protocol === 'file:' ? 'file' : isIOS() ? 'ios' : 'android';
    for (const el of $('install').querySelectorAll('[data-os]')) el.hidden = el.dataset.os !== kind;
    openSub('install', 'title');
  };
  refresh();
  // Installed on Android: hold the game in landscape where the platform allows it.
  if (standalone()) screen.orientation?.lock?.('landscape').catch(() => {});
}
