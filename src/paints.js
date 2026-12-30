// Paint jobs for the player's ship, unlocked by clearing missions (0 = the standard livery).
import { progress } from './campaign.js';
import { SCHEMES } from './ship.js';

const P = SCHEMES.player;
export const PAINTS = [
  { name: 'PADRÃO', need: 0, hull: P.hull, accent: P.accent, accent2: P.accent2 },
  { name: 'MARÉ', need: 1, hull: '#dff4f6', accent: '#0f9fb8', accent2: '#0b3f7a' },
  { name: 'SARGAÇO', need: 2, hull: '#d9d0e8', accent: '#7a3fd0', accent2: '#ff5ad0' },
  { name: 'DUNA', need: 3, hull: '#f0dfbe', accent: '#b8742a', accent2: '#5a2f18' },
  { name: 'NEVASCA', need: 4, hull: '#ffffff', accent: '#9fc4dc', accent2: '#5f7f9c' },
  { name: 'ESMERALDA', need: 5, hull: '#e2efe0', accent: '#1f9a4c', accent2: '#e0c040' },
  { name: 'CORVO ESCARLATE', need: 6, hull: '#22242c', accent: '#d01c30', accent2: '#ff8a3a' },
  { name: 'AMANHECER', need: 7, hull: '#e8b84a', accent: '#fff2cc', accent2: '#c0482a' },
];
export const paintUnlocked = (i) => !!PAINTS[i] && Object.keys(progress().cleared).length >= PAINTS[i].need;
export function applyPaint(ship, i = 0) {
  const p = PAINTS[i] || PAINTS[0];
  for (const k of ['hull', 'accent', 'accent2']) ship.model.mats[k].color.set(p[k]);
}
