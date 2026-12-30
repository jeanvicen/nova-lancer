// Shared pieces for the stage files of missions 3–7: radio sequencing, terrain and decoration helpers, the boss
// approach, and the obstacles those worlds are built from (spire, lintel, geyser, press, worm).
import * as THREE from 'three';
import { G, clamp, lerp, smoothstep, mulberry32, hash2, TAU, emit } from '../core.js';
import { Prop, registerProp, hitObstacle } from '../props.js';
import { radio, radioBusy, warning } from '../hud.js';
import { AudioSys } from '../audio.js';
import { paint } from '../enemies.js';
import { mergeGeometries, emissiveVertexMaterial, groundHeight, railToWorld } from '../world.js';
import { beam, glow, sparks, splash, FX } from '../fx.js';

// ============================================================ Radio sequencing
// Lines queue up and are spoken one at a time; a line whose stretch of the course has passed is dropped.
const SEQ = [];
export const sayBy = (until, ...lines) => { for (const L of lines) SEQ.push({ L, until }); };
export const say = (...lines) => sayBy(G.rail.d + 1200, ...lines);
export function updateSeq() {
  if (G.state !== 'play') return;
  while (SEQ.length && G.rail.d > SEQ[0].until) { const { L } = SEQ.shift(); if (typeof L === 'function') L(); }
  if (SEQ.length && !radioBusy()) { const { L } = SEQ.shift(); if (typeof L === 'function') L(); else radio(...L); }
}
export const clearSeq = () => { SEQ.length = 0; };

// ============================================================ Course helpers
export const WING_REAR_AT = 640;
// The run-up to every boss: alarm, a checkpoint of its own, then the encounter.
export function bossApproach(at, who, text) {
  at(10550, () => { radio(who, text, { prio: 2, hold: 1.4 }); warning(true); AudioSys.stopMusic(1.2); G.warnLoop = AudioSys.loop('siren'); });
  at(10720, () => { G.run.checkpoint = 10700; });
  at(10760, () => { warning(false); if (G.warnLoop) { G.warnLoop.stop(0.5); G.warnLoop = null; } emit('bossStart'); });
}
// Weights of consecutive zones: bands = [[name, startsAt], …] cross-faded over `fade` metres.
export function zones(bands, fade = 500) {
  return (d, out = {}) => {
    bands.forEach(([name, from], i) => {
      const a = i === 0 ? 1 : smoothstep(from, from + fade, d), b = i === bands.length - 1 ? 0 : smoothstep(bands[i + 1][1], bands[i + 1][1] + fade, d);
      out[name] = a * (1 - b);
    });
    return out;
  };
}
export const valley = (adx, half, slope, floor, top) => lerp(floor, top, smoothstep(half, half + slope, adx));

// ============================================================ Decorations
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function instances(list, geo, mat, mats, shadow = true) {
  if (!mats.length) return;
  const im = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  im.castShadow = im.receiveShadow = shadow;
  im.computeBoundingSphere();
  G.scene.add(im); list.push(im);
}
// n random spots of one chunk between lateral distances near..far; keep(h, adx) filters by ground height.
export function scatter(ci, KIT, world, { n, near, far, keep, seed = 0, scale = [0.7, 1.7], tall = [0.9, 1.3], sink = 0.4, tilt = 0 }) {
  const rnd = mulberry32(ci * 7919 + 17 + seed * 131), out = [];
  for (let i = 0; i < n; i++) {
    const d = ci * KIT.CHUNK + rnd() * KIT.CHUNK, side = rnd() < 0.5 ? -1 : 1, adx = near + Math.pow(rnd(), 1.4) * (far - near);
    const x = world.pathX(d) + side * adx, h = world.terrainHeight(x, -d), sc = scale[0] + rnd() * (scale[1] - scale[0]), ta = tall[0] + rnd() * (tall[1] - tall[0]);
    const rot = _q.setFromEuler(_e.set((rnd() - 0.5) * tilt, rnd() * TAU, (rnd() - 0.5) * tilt));
    if (keep && !keep(h, adx)) continue;
    out.push(_m.compose(_p.set(x, h - sink * sc, -d), rot, _s.set(sc, sc * ta, sc)).clone());
  }
  return out;
}
export const jitter = (x, z) => 0.9 + 0.2 * hash2(Math.floor(x * 3.1), Math.floor(z * 2.7));
const _lin = {};
export const lin = (hex) => _lin[hex] || (_lin[hex] = new THREE.Color(hex));

let _mat = null;
export const kitMat = () => _mat || (_mat = emissiveVertexMaterial({ roughness: 0.75, metalness: 0.15 }, 2.6));
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0);
const cyl = (r1, r0, h, n = 8) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0);

// ============================================================ Obstacles
// Columns standing in the way; `r` is the collision radius.
const SPIRES = {
  ruin: (h) => { const p = [paint(cyl(5, 7, h, 4), '#b98a52'), paint(new THREE.ConeGeometry(7.2, 8, 4).translate(0, h + 4, 0), '#8c6238'), paint(new THREE.BoxGeometry(13, 4, 13).translate(0, 1, 0), '#7a5836')]; for (let y = 14; y < h - 6; y += 14) p.push(paint(new THREE.CylinderGeometry(6.2, 6.3, 0.9, 4).translate(0, y, 0), y % 28 ? '#46e0ff' : '#ffb03a', 1)); return p; },
  ice: (h) => [paint(cone(8, h, 6), '#a9dcf2'), paint(cone(5, h * 0.62, 5).rotateZ(-0.3).translate(5, 0, 1), '#d8f4ff'), paint(cone(4, h * 0.5, 5).rotateZ(0.34).translate(-5, 0, 2), '#7fc0e4'), paint(cone(2.6, h * 0.8, 5).translate(0, h * 0.06, 6), '#c8f2ff', 0.35)],
  trunk: (h) => { const p = [paint(cyl(5.2, 8, h, 9), '#5b4630'), paint(cyl(8.4, 12, 7, 7), '#4a3826')]; for (let i = 0; i < 5; i++) p.push(paint(new THREE.IcosahedronGeometry(15 - i, 1).scale(1.2, 0.5, 1.2).translate(Math.sin(i * 2.4) * 13, h + 2 + i * 5, Math.cos(i * 2.4) * 13), i % 2 ? '#2f7a3a' : '#25632f')); for (let i = 0; i < 4; i++) p.push(paint(new THREE.TorusGeometry(6.6 - i * 0.4, 0.5, 4, 9).rotateX(1.5 + i * 0.05).translate(0, 12 + i * h * 0.2, 0), '#7dff9a', 0.7)); return p; },
  basalt: (h) => { const p = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, k = i ? 5 : 0; p.push(paint(cyl(3.4, 3.8, h * (i ? 0.62 + (i * 37 % 10) * 0.035 : 1), 6).translate(Math.cos(a) * k, 0, Math.sin(a) * k), i % 2 ? '#2b2527' : '#39302f')); } p.push(paint(new THREE.TorusGeometry(8.4, 0.7, 4, 12).rotateX(Math.PI / 2).translate(0, 5, 0), '#ff6a1a', 1)); return p; },
  forge: (h) => { const p = [paint(new THREE.BoxGeometry(13, h, 13).translate(0, h / 2, 0), '#33282a'), paint(cyl(4.6, 5.6, h * 0.24, 10).translate(0, h, 0), '#4b3a38'), paint(new THREE.TorusGeometry(4.6, 0.6, 4, 12).rotateX(Math.PI / 2).translate(0, h * 1.24, 0), '#ff7a2a', 1)]; for (let y = 10; y < h; y += 13) p.push(paint(new THREE.BoxGeometry(9, 1.6, 13.4).translate(0, y, 0), '#ff7a2a', 0.8)); return p; },
};
class Spire extends Prop {
  constructor(s, o) {
    super('spire', s, o);
    this.h = o.h ?? 80; this.r = o.r ?? 8.5;
    railToWorld(s, this.u, 0, _p);
    this.base = o.base ?? Math.max(-6, groundHeight(_p.x, _p.z)) - 2;
    this.mesh = new THREE.Mesh(mergeGeometries(SPIRES[o.style || 'ruin'](this.h)), kitMat());
    this.mesh.position.set(this.u, this.base, 0); this.mesh.rotation.y = s; this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.root.add(this.mesh);
  }
  update() { const r = this.rel(); if (Math.abs(r.ds) < this.r && Math.abs(r.u) < this.r && r.v < this.base + this.h + 2 && G.player.alive) hitObstacle(r.u > 0 ? 1 : -1, 0); }
  dispose() { super.dispose(); this.mesh.geometry.dispose(); }
}
// A beam of stone / ice / wood across the whole corridor at height v, held by two posts: go over or under.
const BEAMS = { ruin: ['#b98a52', '#46e0ff'], ice: ['#a9dcf2', '#c8f2ff'], trunk: ['#5b4630', '#7dff9a'], basalt: ['#39302f', '#ff6a1a'], forge: ['#3d3032', '#ff7a2a'] };
class Lintel extends Prop {
  constructor(s, o) {
    super('lintel', s, o);
    const [body, seam] = BEAMS[o.style || 'ruin'];
    this.mesh = new THREE.Mesh(mergeGeometries([
      paint(new THREE.BoxGeometry(112, 8, 9).translate(0, this.v, 0), body), paint(new THREE.BoxGeometry(100, 0.9, 9.4).translate(0, this.v, 0), seam, 1),
      ...[-1, 1].map(k => paint(new THREE.BoxGeometry(12, this.v + 34, 12).translate(k * 56, (this.v - 22) / 2, 0), body)),
      ...[-1, 1].map(k => paint(new THREE.BoxGeometry(16, 5, 15).translate(k * 56, this.v + 7, 0), body))]), kitMat());
    this.mesh.castShadow = true; this.root.add(this.mesh);
  }
  update() { const r = this.rel(); if (Math.abs(r.ds) < 6 && Math.abs(r.v - this.v) < 5.6 && G.player.alive) hitObstacle(0, r.v > this.v ? 1 : -1); }
  dispose() { super.dispose(); this.mesh.geometry.dispose(); }
}
// A column of lava or lightning that comes and goes: a thin glow warns, then it strikes.
class Geyser extends Prop {
  constructor(s, o) { super('geyser', s, o); this.c = o.style === 'bolt' ? [2.4, 3.6, 6] : [6, 1.8, 0.35]; this.t = o.phase ?? 0; this.per = o.period ?? 2.6; this.hitT = 0; }
  update(dt) {
    this.t += dt; this.hitT -= dt;
    const r = this.rel(); if (r.ds < -900) return;
    const k = this.t % this.per, warn = 0.8, on = k > warn && k < warn + 1, c = this.c, bolt = this.o.style === 'bolt';
    railToWorld(this.s, this.u, -4, _a);
    if (k < warn) { railToWorld(this.s, this.u, bolt ? 110 : 10 + k * 14, _b); beam(_a, _b, 0.5 + k, c[0] * 0.4, c[1] * 0.4, c[2] * 0.4); glow(_a, 10 + k * 10, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 0.8); }
    else if (on) {
      if (!this.live) { this.live = true; if (r.ds > -350) AudioSys.sfx(bolt ? 'explodeM' : 'boost', { pitch: bolt ? 1.7 : 0.5, vol: 0.5 }); }
      if (bolt) { _p.copy(_a); for (let i = 1; i <= 5; i++) { railToWorld(this.s, this.u + (i < 5 ? (Math.random() - 0.5) * 9 : 0), i * 23, _b); beam(_p, _b, 2.6, c[0], c[1], c[2]); _p.copy(_b); } }
      else { const h = 78 * Math.min(1, (k - warn) * 5); railToWorld(this.s, this.u, h, _b); beam(_a, _b, 8, c[0], c[1], c[2]); beam(_a, _b, 3.4, 6, 4.4, 1.6); glow(_b, 20, c[0], c[1], c[2], 0.8); if (r.ds > -400) FX.add.spawn(_b.x, _b.y, _b.z, (Math.random() - 0.5) * 30, 10 + Math.random() * 20, (Math.random() - 0.5) * 30, 0.9, 3, 0.6, [5, 1.8, 0.4, 1], [1.4, 0.2, 0.05, 0], 2, { grav: 40 }); }
      if (this.hitT <= 0 && Math.abs(r.ds) < 6 && Math.abs(r.u) < 5.5 && G.player.alive) { this.hitT = 1; G.player.damage(15, true); sparks(G.player.pos, null, 18, c, 35, 1); }
    } else this.live = false;
  }
}
// A forge hammer the width of the corridor, pumping up and down.
class Press extends Prop {
  constructor(s, o) {
    super('press', s, o);
    this.lo = o.lo ?? 12; this.hi = o.hi ?? 52; this.t = o.phase ?? 0;
    this.bar = new THREE.Mesh(mergeGeometries([paint(new THREE.BoxGeometry(104, 12, 12), '#3d3032'), paint(new THREE.BoxGeometry(104, 1.2, 12.6).translate(0, -5.6, 0), '#ff7a2a', 1), paint(new THREE.BoxGeometry(104, 1.2, 12.6).translate(0, 5.6, 0), '#ff7a2a', 1),
      ...[-36, -12, 12, 36].map(x => paint(new THREE.BoxGeometry(3, 90, 3).translate(x, 50, 0), '#5a4643'))]), kitMat());
    this.posts = new THREE.Mesh(mergeGeometries([-1, 1].map(k => paint(new THREE.BoxGeometry(10, 130, 16).translate(k * 57, 50, 0), '#2a2022'))), kitMat());
    this.bar.castShadow = true; this.root.add(this.bar, this.posts);
  }
  update(dt) {
    this.t += dt;
    const k = 0.5 - 0.5 * Math.cos(this.t * (this.o.speed ?? 1.7)); this.v = lerp(this.lo, this.hi, k); this.bar.position.y = this.v;
    const r = this.rel(); if (Math.abs(r.ds) < 7 && Math.abs(r.v - this.v) < 7.6 && G.player.alive) hitObstacle(0, r.v > this.v ? 1 : -1);
  }
  dispose() { super.dispose(); this.bar.geometry.dispose(); this.posts.geometry.dispose(); }
}
// A giant worm that leaps across the course as the player comes near.
class Worm extends Prop {
  constructor(s, o) {
    super('worm', s, o);
    this.dir = o.dir ?? 1; this.k = -1;
    const [c1, c2, seam] = o.style === 'lava' ? ['#3a2422', '#572a20', '#ff6a1a'] : ['#a3713c', '#c99a5c', '#ff8a2a'];
    this.seg = [];
    for (let i = 0; i < 14; i++) {
      const r = (i === 0 ? 7.4 : 7) * (1 - i / 14 * 0.72);
      const parts = [paint(new THREE.SphereGeometry(r, 9, 6).scale(1, 1, 0.8), i % 2 ? c1 : c2), paint(new THREE.TorusGeometry(r, r * 0.13, 4, 10), i % 3 ? c1 : seam, i % 3 ? 0 : 1)];
      if (i === 0) { parts.push(paint(new THREE.CircleGeometry(r * 0.72, 10).translate(0, 0, -r * 0.82).rotateY(0), '#ff3a1a', 1)); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; parts.push(paint(new THREE.ConeGeometry(1, 5, 4).rotateX(-Math.PI / 2 + 0.25).rotateZ(a).translate(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, -r * 0.8), '#f2e4c4')); } }
      const m = new THREE.Mesh(mergeGeometries(parts), kitMat()); m.castShadow = true; m.visible = false; this.root.add(m); this.seg.push(m);
    }
    this.hitT = 0;
  }
  at(k, out) { return out.set(this.dir * lerp(-78, 78, k), Math.sin(clamp(k, -0.2, 1.2) * Math.PI) * (this.o.h ?? 62) - 9, 0); }
  update(dt) {
    const r = this.rel(); this.hitT -= dt;
    if (this.k < -0.5) { if (r.ds > -(this.o.from ?? 330)) { this.k = 0; AudioSys.sfx('roar', { pitch: 1.2, vol: 0.6 }); railToWorld(this.s, -this.dir * 74, 0, _p); splash(_p, 1.6); } else return; }
    this.k += dt / 3.1;
    for (let i = 0; i < this.seg.length; i++) {
      const k = this.k - i * 0.036, m = this.seg[i];
      m.visible = k > 0 && k < 1; if (!m.visible) continue;
      this.at(k, m.position); this.at(k + 0.01, _a); m.lookAt(railToWorldOf(this.root, _a)); m.rotateY(Math.PI);
      if (this.hitT <= 0 && Math.abs(r.ds) < 8 && Math.hypot(G.player.u - m.position.x, G.player.v - m.position.y) < 9 && G.player.alive) { this.hitT = 1; hitObstacle(G.player.u > m.position.x ? 1 : -1, 0); }
    }
  }
  dispose() { super.dispose(); for (const m of this.seg) m.geometry.dispose(); }
}
const railToWorldOf = (root, p) => { root.updateMatrixWorld(); return p.applyMatrix4(root.matrixWorld); };
registerProp('spire', Spire); registerProp('lintel', Lintel); registerProp('geyser', Geyser); registerProp('press', Press); registerProp('worm', Worm);
