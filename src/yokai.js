// Bosses of missions 3–7. One engine (class Yokai) runs them all: a body that hangs ahead of the squadron, a set of
// destroyable parts and a core that only opens once every part is down. What differs between them — geometry, how the
// parts move and which attacks they pick from — is a spec object (SPECS at the bottom).
// Same interface as the other bosses (boss.js): start / stop / update, hp / maxHp, headPos, botAim, blocksFlare.
import * as THREE from 'three';
import { G, rand, clamp, lerp, damp, TAU, emit, diff, pick, easeInOutCubic, easeOutCubic } from './core.js';
import { railFrame, railToWorld, emissiveVertexMaterial, mergeGeometries } from './world.js';
import { explode, glow, beam, sparks, addShake, bigFlash } from './fx.js';
import { TARGETS, enemyShot, aimAtPlayer } from './weapons.js';
import { AudioSys } from './audio.js';
import { loft, slab, mirrorX } from './ship.js';
import { paint, spawnEnemy } from './enemies.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _v = V(0, 0, 0), _v2 = V(0, 0, 0), _a = V(0, 0, 0), _b = V(0, 0, 0), _p = V(0, 0, 0), _f = V(0, 0, 0), _r = V(0, 0, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(1, 1, 1), UP = V(0, 1, 0);
const oval = (rx, ry, n = 10, y = 0) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n * TAU; a.push([Math.cos(t) * rx, y + Math.sin(t) * ry]); } return a; };
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const both = (g, hex, em = 0) => [paint(g, hex, em), paint(mirrorX(g), hex, em)];

// ============================================================ Attacks
// An attack is { start?(b, st), run(b, st, dt) → true when finished }. `st.t` counts up from 0. Hits are tested in the
// player's own plane (rail distance d), so every telegraph is drawn exactly where the damage will land.
const hurt = (b, n) => { if (G.player.damage(n)) { addShake(0.5); return true; } return false; };
const muzzle = (b) => b.muzzleW;

const ATTACKS = {
  // A fan of heavy shots aimed at the player
  fan: { run(b, st, dt) {
    st.n = st.n ?? 0;
    if (st.t > st.n * 0.55) {
      const n = b.enraged ? 7 : 5, base = aimAtPlayer(muzzle(b), 140, 0);
      for (let i = 0; i < n; i++) enemyShot(muzzle(b), base.clone().applyAxisAngle(UP, (i - (n - 1) / 2) * 0.12), i % 2 ? 'orb' : 'big');
      AudioSys.sfx('enemyShot', { pitch: 0.55 });
      st.n++;
    }
    return st.n >= 3;
  } },
  // Rings of orbs with one gap to slip through
  rings: { run(b, st) {
    st.n = st.n ?? 0;
    if (st.t > st.n * 0.8) {
      const base = aimAtPlayer(muzzle(b), 120, 0), ax = base.clone().normalize(), perp = V(0, 0, 0).crossVectors(ax, UP).normalize();
      const N = 16, gap = Math.floor(rand(0, N));
      for (let i = 0; i < N; i++) if ((i - gap + N) % N > 3) enemyShot(muzzle(b), base.clone().add(perp.clone().applyAxisAngle(ax, i / N * TAU).multiplyScalar(st.n % 2 ? 14 : 26)), 'orb');
      AudioSys.sfx('enemyShot', { pitch: 0.7 });
      st.n++;
    }
    return st.n >= (b.enraged ? 4 : 3);
  } },
  // A rotating two-armed spiral
  spiral: { run(b, st, dt) {
    st.c = (st.c ?? 0) - dt;
    if (st.c <= 0) {
      st.c = 0.09 / diff().fire;
      const base = aimAtPlayer(muzzle(b), 125, 0), ax = base.clone().normalize(), perp = V(0, 0, 0).crossVectors(ax, UP).normalize();
      for (let k = 0; k < 2; k++) enemyShot(muzzle(b), base.clone().add(perp.clone().applyAxisAngle(ax, st.t * 3.4 + k * Math.PI).multiplyScalar(10 + 18 * (st.t % 1))), 'orb');
      if ((st.k = (st.k ?? 0) + 1) % 3 === 0) AudioSys.sfx('enemyShot', { pitch: 0.95, vol: 0.4 });
    }
    return st.t > 3;
  } },
  // Homing missiles thrown wide from the parts still standing
  missiles: { run(b, st) {
    st.n = st.n ?? 0;
    const N = b.enraged ? 8 : 5;
    if (st.t > st.n * 0.18) {
      const from = b.parts.filter(p => p.state === 'on'), o = from.length ? from[st.n % from.length].pos : muzzle(b);
      const side = st.n % 2 ? 1 : -1;
      enemyShot(o, aimAtPlayer(o, 80, 0).addScaledVector(_r, side * rand(20, 45)).add(_v.set(0, rand(10, 45), 0)), 'missile', { turn: 1.5 });
      AudioSys.sfx('missile', { vol: 0.5 });
      st.n++;
    }
    return st.n >= N;
  } },
  // Pillars of lightning / ice / lava: thin lines warn for a second, then strike
  columns: { start(b, st) { st.k = 0; ATTACKS.columns.plan(b, st); },
    plan(b, st) {
      const P = G.player, n = b.enraged ? 4 : 3, off = pick([0, 0, 9, -9]);
      st.us = [P.u + off]; while (st.us.length < n) st.us.push(rand(-44, 44));
      st.t = 0; st.hit = false; AudioSys.sfx('warning', { vol: 0.25 });
    },
    run(b, st) {
      const warn = 1.0, dur = 0.45, c = b.spec.glow, live = st.t > warn;
      if (live && !st.boom) { st.boom = true; AudioSys.sfx('explodeL', { pitch: 1.5, vol: 0.7 }); addShake(0.35); }
      for (const u of st.us) {
        railToWorld(G.rail.d + 4, u, -4, _a); railToWorld(G.rail.d + 4, u + (live ? rand(-1, 1) : 0), 90, _b);
        const w = live ? 7 * (1 - (st.t - warn) / dur * 0.6) : 0.3 + 0.5 * st.t;
        beam(_a, _b, w, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5);
        if (live) { beam(_a, _b, w * 0.3, 1.6, 1.6, 1.6); if (!st.hit && Math.abs(G.player.u - u) < 5) st.hit = hurt(b, 16); }
      }
      if (st.t > warn + dur) { st.boom = false; if (++st.k >= (b.enraged ? 3 : 2)) return true; ATTACKS.columns.plan(b, st); }
      return false;
    } },
  // A beam from the mouth that sweeps the play area, either across or from top to bottom
  sweep: { start(b, st) { st.vert = Math.random() < 0.4; st.dir = Math.random() < 0.5 ? 1 : -1; st.v = clamp(G.player.v, 8, 50); st.u = G.player.u; st.loop = AudioSys.loop('beamCharge'); b.mouthT = 3; },
    run(b, st) {
      const warn = 1.1, dur = b.enraged ? 1.7 : 2.1, live = st.t > warn, k = clamp((st.t - warn) / dur, 0, 1), c = b.spec.glow;
      if (live && !st.on) { st.on = true; st.loop?.stop(0.1); st.loop = AudioSys.loop('beam'); }
      const u = st.vert ? st.u : st.dir * lerp(56, -56, k), v = st.vert ? (st.dir > 0 ? lerp(62, 0, k) : lerp(0, 62, k)) : st.v;
      railToWorld(G.rail.d, u, v, _b); _v.subVectors(_b, muzzle(b)); _b.addScaledVector(_v, 0.35);
      if (live) {
        beam(muzzle(b), _b, 5.5 + rand(-0.6, 0.6), c[0] * 1.6, c[1] * 1.6, c[2] * 1.6); beam(muzzle(b), _b, 2, 5, 5, 5);
        glow(muzzle(b), 16, c[0], c[1], c[2], 1);
        if (!st.hit && Math.hypot(G.player.u - u, G.player.v - v) < 5.2) st.hit = hurt(b, 18);
      } else { beam(muzzle(b), _b, 0.35, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5); glow(muzzle(b), 4 + st.t * 9, c[0], c[1], c[2], 0.9); }
      if (st.t > warn + dur) { st.loop?.stop(0.2); st.loop = null; return true; }
      return false;
    },
    stop(st) { st.loop?.stop(0.1); st.loop = null; } },
  // The whole body rushes in close and pulls back
  ram: { start(b, st) { st.u = G.player.u; st.v = clamp(G.player.v, 10, 46); emit('bossCharge'); AudioSys.sfx('roar', { pitch: 1.4, vol: 0.6 }); },
    run(b, st) {
      if (st.t < 1.1) { b.want(b.spec.hs + 25, st.u, st.v, 2); glow(b.headPos, 14 + Math.sin(st.t * 30) * 4, ...b.spec.glow, 0.8); st.u = damp(st.u, G.player.u, 3, G.dt || 0.016); }
      else if (st.t < 2.1) { b.want(6, st.u, st.v, 5.5); if (!st.hit && b.hs < 26 && Math.hypot(G.player.u - b.hu, G.player.v - b.hv) < b.spec.ramR) { st.hit = hurt(b, 20); if (st.hit) { G.player.vu = (G.player.u > b.hu ? 1 : -1) * 34; AudioSys.sfx('crash', { pitch: 0.6 }); } } }
      return st.t > 2.3;
    } },
  // Call in small fry
  minions: { start(b) {
    AudioSys.sfx('roar', { pitch: 1.7, vol: 0.45 });
    const [type, n] = b.spec.minion;
    for (let i = 0; i < n; i++) spawnEnemy(type, type === 'seeker' ? 'seek' : 'hold', { s: G.rail.d + b.hs, dist: 105 + (i % 2) * 14, enter: 1.6, wait: 1 + i * 0.5, stay: 7, u: (i - (n - 1) / 2) * 22, v: 16 + (i % 2) * 18, au: 8, ph: i * 2 }, i === 0 ? { carry: pick(b.spec.drops) } : {});
  }, run: (b, st) => st.t > 0.8 },
  // Each surviving part fires at the player in turn
  chorus: { run(b, st) {
    st.n = st.n ?? 0;
    const on = b.parts.filter(p => p.state === 'on');
    if (!on.length) return true;
    if (st.t > st.n * 0.22) {
      const p = on[st.n % on.length];
      const base = aimAtPlayer(p.pos, 165, 0.01);
      for (const a of b.enraged ? [-0.07, 0.07] : [0]) enemyShot(p.pos, base.clone().applyAxisAngle(UP, a), 'laser');
      p.flash = 0.6; AudioSys.sfx('enemyShot', { pitch: 1.2, vol: 0.5 });
      st.n++;
    }
    return st.n >= Math.max(6, on.length * 1.5);
  } },
  // Slow heavy curtain (webs, embers): a lattice of big shots with holes, drifting in
  lattice: { run(b, st) {
    if (st.done) return st.t > 1.2;
    st.done = true;
    const skip = Math.floor(rand(0, 5));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      if (i === skip || (i + j) % 5 === 4) continue;
      railToWorld(G.rail.d, -40 + i * 20, 8 + j * 20, _b);
      enemyShot(muzzle(b), _v.subVectors(_b, muzzle(b)).normalize().multiplyScalar(110 * diff().bulletSpeed), 'big');
    }
    AudioSys.sfx('missile', { pitch: 0.6 });
    return false;
  } },
};

// ============================================================ Engine
export class Yokai {
  constructor(spec) {
    this.spec = spec;
    this.mat = emissiveVertexMaterial({ roughness: spec.rough ?? 0.5, metalness: spec.metal ?? 0.35, emissive: new THREE.Color(spec.ambient ?? '#1a1614'), ...(spec.matOpts || {}) }, 3.2);
    this.root = new THREE.Group();
    this.M = {};                                  // named meshes, posed by spec.animate
    const geos = spec.geos();
    for (const [k, g] of Object.entries(geos.body)) this.M[k] = this.mesh(g);
    this.partGeos = geos;
    this.parts = spec.parts.map((d, i) => {
      const m = this.mesh(Array.isArray(geos.part) ? geos.part[i % geos.part.length] : geos.part);
      const p = { i, d, mesh: m, state: 'on', hp: 1, flash: 0, k: 1, off: V(0, 0, 0), spin: V(0, 0, 0), pos: V(0, 0, 0), offT: 0 };
      p.target = { pos: p.pos, radius: d.r ?? spec.partR, alive: true, lockable: true, hittable: true, hit: (dmg, at, src) => this.hitPart(p, dmg, at, src) };
      return p;
    });
    // struts: unit cylinders stretched between two points (legs, necks, tails)
    if (spec.struts) {
      this.struts = new THREE.InstancedMesh(geos.strut, this.mat, spec.struts);
      this.struts.frustumCulled = false; this.struts.castShadow = true;
      this.root.add(this.struts);
    }
    this.coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1, 1) });
    this.core = new THREE.Mesh(ball(spec.coreR ?? 4, 2), this.coreMat);
    this.root.add(this.core);
    this.headPos = V(0, 0, 0); this.muzzleW = V(0, 0, 0);
    this.active = false;
    const self = this;
    this.coreT = { pos: V(0, 0, 0), radius: (spec.coreR ?? 4) + 2, alive: true, lockable: false, hittable: false, hp: spec.hp,
      hit(dmg, p, src) {
        if (!self.active || self.phase === 'dying') return 'none';
        if (self.openK < 0.6) { sparks(p || this.pos, null, 6, [3, 3.5, 4], 25, 1); return 'armor'; }
        this.hp -= dmg * (src === 'bomb' ? 0.6 : 1);
        self.flash = 1;
        emit('bossHit');
        if (this.hp <= 0) { this.hp = 0; self.die(); return 'kill'; }
        return 'hit';
      } };
    this.bodyT = (spec.hull || []).map(([x, y, z, r]) => ({ local: V(x, y, z), pos: V(0, 0, 0), radius: r, alive: true, lockable: false, hittable: true, hit: () => 'armor' }));
    this.targets = [this.coreT, ...this.bodyT, ...this.parts.map(p => p.target)];
  }
  mesh(g) { const m = new THREE.Mesh(g, this.mat); m.castShadow = true; this.root.add(m); return m; }
  get maxHp() { return this.spec.hp; }
  get hp() { return this.coreT.hp; }

  start() {
    const S = this.spec;
    this.active = true; this.phase = 'intro'; this.pt = 0; this.t = 0;
    this.flash = 0; this.openK = 0; this.openT = 0; this.mouthT = 0; this.mouthK = 0;
    this.enraged = false; this.roared = false; this.reported = false; this.wait = 1.6; this.atk = null; this.st = null; this.last = null; this.volleyT = 4;
    this.coreT.hp = S.hp; this.coreT.alive = true;
    this.hs = S.introFrom?.[0] ?? 420; this.hu = S.introFrom?.[1] ?? 0; this.hv = S.introFrom?.[2] ?? S.v; this.roll = 0;
    this.goal = null;
    this.mat.userData.tint.value.setRGB(1, 1, 1); this.mat.userData.emit.value = 3.2;
    for (const p of this.parts) { p.state = 'on'; p.hp = this.partHp(); p.k = 1; p.flash = 0; p.mesh.visible = true; p.off.set(0, 0, 0); }
    for (const k in this.M) this.M[k].visible = true;
    this.core.visible = true; if (this.struts) this.struts.visible = true;
    G.scene.add(this.root);
    this.place(); this.pose(0);
    for (const t of this.targets) { t.alive = true; TARGETS.add(t); }
  }
  stop() {
    this.active = false;
    this.endAttack();
    G.scene.remove(this.root);
    for (const t of this.targets) TARGETS.delete(t);
  }
  partHp() { return (this.spec.partHp ?? 14) * (this.enraged ? 0.8 : 1); }
  want(s, u, v, k = 1.6) { this.goal = { s, u, v, k }; }

  hitPart(p, dmg, at, src) {
    if (p.state !== 'on' || this.phase !== 'fight') return 'none';
    p.hp -= dmg; p.flash = 1; this.flash = Math.max(this.flash, 0.35);
    emit('bossHit');
    if (p.hp > 0) return 'hit';
    p.state = 'off'; p.offT = 0;
    explode(p.pos, 2.4, { debris: 7 }); AudioSys.sfx('explodeL', { vol: 0.8 }); addShake(0.4);
    p.off.set(rand(-1, 1), rand(-1.2, 0.2), rand(-0.4, 0.8)).multiplyScalar(30); p.spin.set(rand(-3, 3), rand(-3, 3), rand(-3, 3));
    this.coreT.hp = Math.max(1, this.coreT.hp - this.spec.hp * (this.spec.partCut ?? 0.045));
    const left = this.parts.filter(o => o.state === 'on').length;
    emit('bossPartDown', left);
    if (left === 0 || this.coreT.hp <= 1) this.open();   // nothing left but the core: no more part hunting
    return 'kill';
  }
  open() {
    this.endAttack();
    this.phase = 'open'; this.openT = this.enraged ? 6 : 7;
    AudioSys.sfx('roar', { pitch: this.spec.pitch ?? 0.8 }); addShake(0.6);
    emit('bossPhase', 2);
  }
  close() {
    this.phase = 'fight'; this.wait = 1.8;
    for (const p of this.parts) { p.state = 'back'; p.offT = -p.i * 0.08; p.hp = this.partHp(); }
    AudioSys.sfx('gateClose', { pitch: 0.6 });
    emit('bossPhase', 4);
  }

  // ------------------------------------------------------------ frame
  update(dt) {
    if (!this.active) return;
    const S = this.spec, P = G.player, T = this.t += dt;
    this.pt += dt;
    railFrame(G.rail.d, _p, null, _r);
    let g = { s: S.hs + Math.sin(T * 0.4) * 10, u: Math.sin(T * 0.31) * (S.roam ?? 20) + P.u * 0.25, v: S.v + Math.sin(T * 0.55) * (S.bob ?? 3), k: 1.6 };
    this.goal = null;
    if (this.phase === 'intro') {
      g = { s: this.pt < 0.8 ? this.hs : S.hs + 15, u: 0, v: S.v, k: 1.7 };
      if (this.pt > (S.roarAt ?? 3.8) && !this.roared) { this.roared = true; AudioSys.sfx('roar', { pitch: S.pitch ?? 0.8 }); addShake(0.8); this.mouthT = 1.6; }
      if (this.pt > 6) { this.phase = 'fight'; this.pt = 0; emit('bossPhase', 1); }
    } else if (this.phase === 'fight') {
      this.attack(dt);
      // a part left alone for long grows back, so finish them quickly
      for (const p of this.parts) if (p.state === 'off' && p.offT > (S.regrow ?? 32)) { p.state = 'back'; p.offT = 0; p.hp = this.partHp(); emit('bossPhase', 5); }
    } else if (this.phase === 'open') {
      g = { s: S.hsOpen ?? S.hs - 25, u: Math.sin(T * 0.5) * 10, v: S.v, k: 1.8 };
      this.openT -= dt;
      this.volleyT -= dt;
      if (this.volleyT <= 0) { this.volleyT = 1.5 / diff().fire; const b = aimAtPlayer(this.muzzleW, 130, 0); for (const a of [-0.1, 0, 0.1]) enemyShot(this.muzzleW, b.clone().applyAxisAngle(UP, a), 'orb'); AudioSys.sfx('enemyShot', { pitch: 0.6 }); }
      if (this.openT <= 0) this.close();
    } else if (this.phase === 'dying') this.dying(dt);
    if (this.goal) g = this.goal;
    this.openK = damp(this.openK, this.phase === 'open' || this.phase === 'dying' ? 1 : 0, this.phase === 'open' ? 5 : 3.5, dt);
    this.mouthT -= dt; this.mouthK = damp(this.mouthK, this.mouthT > 0 ? 1 : 0, 8, dt);
    this.roll = damp(this.roll, clamp((this.hu - g.u) * 0.006, -0.3, 0.3) + Math.sin(T * 0.6) * 0.025, 2, dt);
    this.hs = damp(this.hs, g.s, g.k, dt); this.hu = damp(this.hu, g.u, g.k * 0.8, dt); this.hv = damp(this.hv, g.v, g.k, dt);
    if (!this.enraged && this.coreT.hp < S.hp / 2 && this.phase !== 'dying') {
      this.enraged = true;
      this.mat.userData.tint.value.setRGB(...(S.rageTint ?? [1.3, 0.8, 0.8])); this.mat.userData.emit.value = 5;
      AudioSys.sfx('roar', { pitch: (S.pitch ?? 0.8) * 1.4 });
      emit('bossPhase', 3);
    }
    this.place(); this.pose(dt); this.lights(dt);
  }

  attack(dt) {
    if (!this.atk) {
      this.wait -= dt;
      if (this.wait > 0 || !G.player.alive) return;
      const list = (this.enraged ? [...this.spec.attacks, ...(this.spec.rage || [])] : this.spec.attacks).filter(a => a !== this.last);
      this.last = pick(list);
      this.atk = ATTACKS[this.last]; this.st = { t: 0 };
      this.mouthT = 0.9;
      this.atk.start?.(this, this.st);
    }
    this.st.t += dt;
    if (this.atk.run(this, this.st, dt)) { this.endAttack(); this.wait = (this.enraged ? 0.7 : 1.3) * (this.spec.pace ?? 1) / diff().fire; }
  }
  endAttack() { if (this.atk) this.atk.stop?.(this.st); this.atk = null; this.st = null; }

  place() {
    const d = G.rail.d;
    railFrame(d + this.hs, _p, _f, null);
    railToWorld(d + this.hs, this.hu, this.hv, this.root.position);
    this.root.rotation.set(0, Math.atan2(-_f.x, -_f.z), 0);
    this.root.rotateZ(this.roll);
    this.root.updateMatrixWorld(true);
  }

  // Draws a strut from a to b (boss frame) with radius r; hides the rest at the end of the pose.
  strut(a, b, r) {
    if (this.sn >= this.spec.struts) return;
    _v.subVectors(b, a); const L = _v.length() || 0.01;
    _q.setFromUnitVectors(UP, _v.multiplyScalar(1 / L));
    this.struts.setMatrixAt(this.sn++, _m.compose(a, _q, _s.set(r, L, r)));
  }
  chain(a, c, b, n, r0, r1) {
    let px = a.x, py = a.y, pz = a.z;
    for (let i = 1; i <= n; i++) {
      const k = i / n, q = 1 - k;
      _b.set(q * q * a.x + 2 * q * k * c.x + k * k * b.x, q * q * a.y + 2 * q * k * c.y + k * k * b.y, q * q * a.z + 2 * q * k * c.z + k * k * b.z);
      _a.set(px, py, pz); px = _b.x; py = _b.y; pz = _b.z;
      this.strut(_a, _b, lerp(r0, r1, k));
    }
  }

  pose(dt) {
    this.sn = 0;
    const S = this.spec, o = easeInOutCubic(this.openK);
    for (const p of this.parts) {
      p.offT += dt; p.flash = Math.max(0, p.flash - dt * 5);
      if (p.state === 'back' && p.offT > 1.4) { p.state = 'on'; p.offT = 0; AudioSys.sfx('gateClose', { pitch: 1.3, vol: 0.3 }); }
      p.k = p.state === 'on' ? damp(p.k, 1, 6, dt) : p.state === 'off' ? 0 : clamp(easeOutCubic(p.offT / 1.4), 0, 1);
    }
    S.animate(this, this.t, o, dt);
    for (const p of this.parts) {
      p.mesh.visible = p.state !== 'off' || p.offT < 1.6;
      if (p.state === 'off') { p.mesh.position.addScaledVector(p.off, p.offT); p.mesh.rotation.set(p.spin.x * p.offT, p.spin.y * p.offT, p.spin.z * p.offT); p.mesh.scale.setScalar(Math.max(0.01, 1 - p.offT / 1.6)); }
      else p.mesh.scale.setScalar(Math.max(0.01, p.k));
    }
    if (this.struts) {
      for (let i = this.sn; i < S.struts; i++) this.struts.setMatrixAt(i, _m.makeScale(0, 0, 0));
      this.struts.instanceMatrix.needsUpdate = true;
    }
    this.core.position.copy(S.core);
    this.root.updateMatrixWorld(true);
  }

  lights(dt) {
    const M = this.root.matrixWorld, S = this.spec, c = S.glow, T = this.t;
    this.headPos.copy(S.head).applyMatrix4(M);
    if (S.muzzleMesh) this.muzzleW.copy(S.muzzle).applyMatrix4(this.M[S.muzzleMesh].matrixWorld); else this.muzzleW.copy(S.muzzle).applyMatrix4(M);
    this.core.getWorldPosition(this.coreT.pos);
    const live = this.phase === 'fight' || this.phase === 'open', open = this.openK > 0.6;
    this.coreT.lockable = open && this.phase === 'open'; this.coreT.hittable = live && this.openK > 0.25;
    for (const t of this.bodyT) { t.pos.copy(t.local).applyMatrix4(M); t.hittable = live && !open; }
    for (const p of this.parts) {
      p.mesh.getWorldPosition(p.pos);
      const on = p.state === 'on' && this.phase === 'fight';
      p.target.hittable = p.target.lockable = on;
      if (p.state === 'on' && this.phase !== 'intro') glow(p.pos, (S.partGlow ?? 8) + Math.sin(T * 6 + p.i) * 1.5 + p.flash * 9, c[0] * (0.5 + p.flash), c[1] * (0.5 + p.flash), c[2] * (0.5 + p.flash), 0.7);
    }
    const o = this.openK, pulse = 0.75 + 0.25 * Math.sin(T * 9);
    this.coreMat.color.setRGB(c[0] * (0.5 + o * pulse) + this.flash * 5, c[1] * (0.5 + o * pulse) + this.flash * 5, c[2] * (0.5 + o * pulse) + this.flash * 5);
    this.flash = Math.max(0, this.flash - dt * 6);
    this.mat.userData.flash.value = this.flash * 0.5;
    if (o > 0.3 && this.core.visible) glow(this.coreT.pos, (S.coreR ?? 4) * 3 * o * pulse, c[0] * o, c[1] * o, c[2] * o, 0.9);
    if (this.phase !== 'dying') for (const e of S.eyes || []) { _v.copy(e).applyMatrix4(S.muzzleMesh ? this.M[S.muzzleMesh].matrixWorld : M); glow(_v, (S.eyeGlow ?? 4) + this.mouthK * 3, ...(S.eyeCol ?? c), 0.9); }
    if (this.mouthK > 0.2) glow(this.muzzleW, 7 * this.mouthK, c[0], c[1], c[2], 0.7);
  }

  // ------------------------------------------------------------ death
  die() {
    this.endAttack();
    this.phase = 'dying'; this.pt = 0; this.coreT.alive = false;
    AudioSys.sfx('roar', { pitch: (this.spec.pitch ?? 0.8) * 0.75 });
    bigFlash(0.8, [1, 0.8, 0.8]); addShake(1);
    G.slowMo = 0.3; this.deathT = 0.5; this.deathN = 0; this.deadT = 0;
    emit('bossDying');
  }
  dying() {
    const last = this.spec.deathN ?? 14;
    this.deathT -= G.rdt;
    if (this.deathT <= 0 && this.deathN <= last) {
      this.deathT = 0.14;
      if (this.deathN < last) {
        const p = this.parts[this.deathN];
        const R = this.spec.size ?? 22;
        if (p && p.state !== 'off') { _v.copy(p.pos); p.state = 'off'; p.offT = 0; p.off.set(rand(-20, 20), rand(-20, 20), rand(0, 20)); }
        else _v.copy(this.headPos).add(_v2.set(rand(-R, R), rand(-R, R * 0.6), rand(-8, 8)));
        explode(_v, rand(2.2, 4), { debris: 6 });
        AudioSys.sfx(this.deathN % 2 ? 'explodeM' : 'explodeL', { vol: 0.8 });
      } else {
        explode(this.coreT.pos, 7, { debris: 16 }); explode(this.headPos, 5);
        AudioSys.sfx('explodeL'); AudioSys.sfx('bombBlast');
        bigFlash(1, [1, 0.9, 0.85]); addShake(1.2);
        for (const k in this.M) this.M[k].visible = false;
        for (const p of this.parts) { p.state = 'off'; p.offT = 9; }
        this.core.visible = false; if (this.struts) this.struts.visible = false;
        G.slowMo = 1;
      }
      this.deathN++;
    }
    if (this.deathN > last) { this.deadT += G.rdt; if (this.deadT > 2.2 && !this.reported) { this.reported = true; emit('bossDefeated'); } }
  }

  // ------------------------------------------------------------ interface for main / the test bot
  botAim() {
    if (this.phase === 'fight') { const p = this.parts.find(q => q.state === 'on'); if (p) return p.pos; }
    return this.openK > 0.6 ? this.coreT.pos : this.headPos;
  }
  blocksFlare(sun) {
    if (!this.core.visible) return false;
    _v.copy(this.headPos).project(G.camera);
    return Math.hypot(_v.x - sun.x, _v.y - sun.y) < 0.16 && _v.z < 1;
  }
}

// ============================================================ Geometry helpers
const strutGeo = (hex, seam, sides = 7) => mergeGeometries([
  paint(new THREE.CylinderGeometry(0.82, 1, 1, sides).translate(0, 0.5, 0), hex),
  paint(new THREE.CylinderGeometry(1.12, 1.12, 0.12, sides).translate(0, 0.06, 0), seam[0], seam[1]),
]);
const orbit = (p, x, y, z) => p.mesh.position.set(x, y, z);

// ------------------------------------------------------------ TSUCHIGUMO, the earth spider (Aridia)
function spiderGeos() {
  const C = { shell: '#8a5a2c', dark: '#3a2a20', sand: '#c79a55', red: '#ff5a1f' };
  const ab = [paint(new THREE.SphereGeometry(15, 12, 9).scale(1, 0.86, 1.25).translate(0, 7, -24), C.shell)];
  for (let i = 0; i < 4; i++) ab.push(paint(new THREE.TorusGeometry(14.6 - i * 1.9, 0.7, 4, 18, Math.PI).translate(0, 7.4, -20 - i * 4.2), i % 2 ? C.sand : C.dark));
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) ab.push(paint(ball(1.7 - i * 0.3, 0).translate(sx * (4 + i * 2), 18.5 - i * 1.4, -17 - i * 6), C.red, 1));
  for (let i = 0; i < 9; i++) ab.push(paint(new THREE.ConeGeometry(1.1, 5, 5).translate(Math.sin(i * 2.2) * 8, 20 - Math.abs(Math.sin(i * 2.2)) * 4, -14 - i * 2.4), C.dark));
  const thorax = [paint(loft([{ z: -12, pts: oval(5, 4) }, { z: -4, pts: oval(11, 7) }, { z: 4, pts: oval(10, 6.5) }, { z: 9, pts: oval(5, 4) }]), C.dark),
    paint(new THREE.TorusGeometry(6.4, 0.6, 5, 16).translate(0, 0, 8.4), C.red, 1)];
  const head = [paint(new THREE.SphereGeometry(6, 10, 7).scale(1.15, 0.8, 1).translate(0, 7, 6), C.shell), paint(new THREE.BoxGeometry(9, 1.4, 3).rotateX(-0.4).translate(0, 11, 9), C.sand)];
  for (let i = 0; i < 4; i++) head.push(...both(ball(1.25 - i * 0.16, 1).translate(1.5 + i * 1.7, 8.8 - i * 0.7 + (i % 2) * 1.6, 11.6 - i * 0.9), '#ff2a1a', 1));
  const fang = new THREE.ConeGeometry(1.2, 7, 6).rotateX(Math.PI - 0.5).translate(2.6, 1.6, 12);
  head.push(...both(fang, C.sand), ...both(new THREE.CylinderGeometry(1.5, 1.2, 4, 6).translate(2.6, 5, 10.6), C.dark));
  const plate = mergeGeometries([paint(slab([[0, 6], [8.5, 4.5], [10.5, -2], [6, -7], [0, -8]], 2).rotateX(-Math.PI / 2), C.shell), paint(new THREE.BoxGeometry(0.8, 11, 0.8).translate(4.5, 0, 1.4), C.red, 1)]);
  return { body: { abdomen: mergeGeometries(ab), thorax: mergeGeometries(thorax), face: mergeGeometries(head), plR: plate, plL: mirrorX(plate) },
    part: mergeGeometries([paint(ball(3.4, 1), C.red, 1), paint(new THREE.TorusGeometry(3.7, 0.8, 4, 9), C.dark), paint(new THREE.TorusGeometry(3.7, 0.8, 4, 9).rotateY(Math.PI / 2), C.dark), paint(new THREE.ConeGeometry(1.6, 6, 5).translate(0, 5, 0), C.sand)]),
    strut: strutGeo(C.dark, [C.sand, 0]) };
}
const TSUCHIGUMO = {
  id: 'tsuchigumo', hp: 150, hs: 150, hsOpen: 118, v: 27, roam: 16, bob: 2, partHp: 14, partR: 5.6, size: 24, pitch: 0.7, ramR: 17,
  glow: [4.5, 1.3, 0.3], ambient: '#241a10', eyeGlow: 3, eyeCol: [5, 0.4, 0.2],
  introFrom: [380, 0, -40],
  geos: spiderGeos, struts: 20, coreR: 4,
  core: V(0, 0, 7), head: V(0, 7, 6), muzzle: V(0, 3, 14), eyes: [V(1.6, 9, 13), V(-1.6, 9, 13)],
  hull: [[0, 7, -24, 15], [0, 6, 4, 8]],
  parts: [{}, {}, {}, {}],
  minion: ['drone', 4], drops: ['shield', 'bomb'],
  attacks: ['fan', 'lattice', 'ram', 'minions', 'missiles'], rage: ['rings', 'columns'],
  animate(b, T, o) {
    const M = b.M;
    M.abdomen.rotation.x = Math.sin(T * 1.2) * 0.05; M.face.position.y = Math.sin(T * 2) * 0.4 + o * 4; M.face.rotation.x = -o * 0.35 - b.mouthK * 0.2;
    M.plR.position.set(o * 9, 0, 10 + o * 2); M.plR.rotation.y = o * 1.1; M.plL.position.set(-o * 9, 0, 10 + o * 2); M.plL.rotation.y = -o * 1.1;
    // eight legs in an alternating tetrapod gait; the front four carry the glowing knees
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1, row = i >> 1, ph = T * 4 + (i % 4 < 2 ? 0 : Math.PI) + row, lift = Math.max(0, Math.sin(ph)) * 7;
      const kx = side * (25 + row * 2), ky = 14 + lift * 0.5 - row, kz = 16 - row * 14 + Math.cos(ph) * 3;
      const part = row < 2 ? b.parts[i] : null;
      const hip = _p.set(side * 9, 0, 5 - row * 5);
      if (part) {
        orbit(part, kx, ky, kz); part.mesh.rotation.z = -side * 0.5;
        if (part.state === 'off') { b.strut(hip, _f.set(side * 17, 6, kz * 0.7), 1.5); continue; }
      }
      b.strut(hip, _f.set(kx, ky, kz), 2);
      _v2.set(side * (36 + row * 2), -b.hv + lift - 1, kz + 5 + Math.cos(ph) * 6);
      if (part) _v2.lerp(_f, 1 - part.k);
      b.strut(V(kx, ky, kz), _v2.clone(), 1.35);
    }
  },
};

// ------------------------------------------------------------ YUKI-ONNA, the snow woman (Glacia)
function yukiGeos() {
  const C = { robe: '#dfe9f5', robe2: '#8fb4d8', hair: '#1b2338', skin: '#eaf2fb', ice: '#9fe4ff', obi: '#4c5fae' };
  const robe = [], N = 12;
  robe.push(paint(loft([{ z: 0, pts: oval(4.5, 3.4, N) }, { z: 8, pts: oval(7, 5, N) }, { z: 22, pts: oval(12, 8, N) }, { z: 36, pts: oval(17, 11, N) }]).rotateX(Math.PI / 2).translate(0, 4, 0), C.robe));
  robe.push(paint(new THREE.CylinderGeometry(7.0, 7.4, 5, 12).scale(1, 1, 0.76).translate(0, -4, 0), C.obi));
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; robe.push(paint(new THREE.ConeGeometry(1.8, 14, 4).rotateX(Math.PI).translate(Math.cos(a) * 14, -36, Math.sin(a) * 9), C.ice, 0.55)); }
  for (let i = 0; i < 5; i++) robe.push(paint(new THREE.TorusGeometry(9 + i * 1.9, 0.35, 4, 20).rotateX(Math.PI / 2).scale(1, 1, 0.68).translate(0, -10 - i * 5.4, 0), C.robe2));
  const sleeve = mergeGeometries([paint(loft([{ z: 0, pts: oval(2.4, 2.4) }, { z: 9, pts: oval(3, 4.4, 10, -1.6) }, { z: 20, pts: oval(3.4, 9, 10, -6) }]).rotateY(Math.PI / 2 - 0.35).translate(5, 4, 0), C.robe),
    paint(new THREE.TorusGeometry(5, 0.5, 4, 14).scale(0.7, 1.7, 1).rotateY(Math.PI / 2 - 0.35).translate(24, -2, 7), C.ice, 0.8),
    paint(new THREE.SphereGeometry(1.8, 7, 5).translate(24.5, 2.5, 7.4), C.skin)]);
  const head = [paint(new THREE.SphereGeometry(5.6, 12, 9).scale(0.92, 1.08, 0.92).translate(0, 12, 0.6), C.skin),
    paint(new THREE.SphereGeometry(6.6, 12, 8, 0, TAU, 0, 1.7).scale(1, 1.05, 1).rotateX(-0.42).translate(0, 12.8, -0.8), C.hair),
    paint(loft([{ z: 0, pts: oval(6.2, 3.2, 10) }, { z: 14, pts: oval(8.5, 3.4, 10) }, { z: 34, pts: oval(6, 1.4, 10) }]).rotateX(Math.PI / 2).translate(0, 15, -5), C.hair),
    ...both(new THREE.BoxGeometry(1.9, 0.7, 0.6).rotateZ(0.14).translate(2.1, 12.4, 5.6), '#7fe9ff', 1),
    paint(new THREE.BoxGeometry(1.5, 0.45, 0.5).translate(0, 8.9, 5.4), '#d83a5c', 0.5)];
  for (let i = -2; i <= 2; i++) head.push(paint(new THREE.ConeGeometry(0.8, 7 - Math.abs(i) * 1.4, 5).rotateZ(-i * 0.32).translate(i * 2.7, 20.6 - Math.abs(i) * 1.2, 0), C.ice, 0.9));
  const plate = mergeGeometries([paint(new THREE.OctahedronGeometry(5, 0).scale(0.8, 1.5, 0.4).translate(3, 0, 0), C.ice, 0.25), paint(new THREE.OctahedronGeometry(2.6, 0).scale(0.6, 1.8, 0.5).translate(6, 3, 0), C.robe2)]);
  return { body: { robe: mergeGeometries(robe), slR: sleeve, slL: mirrorX(sleeve), face: mergeGeometries(head), plR: plate, plL: mirrorX(plate) },
    part: mergeGeometries([paint(new THREE.OctahedronGeometry(3.6, 0).scale(0.8, 2, 0.8), C.ice, 0.5), paint(new THREE.OctahedronGeometry(2, 0).scale(0.7, 2.2, 0.7), '#e8fbff', 1), ...[0, 1, 2].map(i => paint(new THREE.OctahedronGeometry(1.4, 0).scale(0.6, 2.2, 0.6).rotateZ(i * 2.1 + 0.6).translate(Math.cos(i * 2.1) * 3, Math.sin(i * 2.1) * 3, 0), C.robe2))]) };
}
const YUKIONNA = {
  id: 'yukionna', hp: 160, hs: 142, hsOpen: 112, v: 34, roam: 18, bob: 4, partHp: 9, partR: 6.8, size: 20, pitch: 1.6, ramR: 14, regrow: 34,
  glow: [0.9, 3, 4.6], ambient: '#24303e', rough: 0.35, metal: 0.1, rageTint: [0.75, 0.85, 1.35], eyeGlow: 3,
  introFrom: [330, 0, 110],
  geos: yukiGeos, coreR: 3.6, core: V(0, 1, 6.5), head: V(0, 12, 0), muzzle: V(0, 9, 7), muzzleMesh: 'face', eyes: [V(2.1, 12.4, 6.4), V(-2.1, 12.4, 6.4)],
  hull: [[0, 12, 0, 6.5], [0, -14, 0, 11]],
  parts: [{}, {}, {}, {}, {}, {}],
  minion: ['interceptor', 3], drops: ['shield', 'laser'],
  attacks: ['spiral', 'columns', 'chorus', 'rings'], rage: ['sweep', 'minions', 'columns'],
  animate(b, T, o) {
    const M = b.M, w = Math.sin(T * 0.9);
    M.robe.rotation.set(w * 0.05, 0, Math.sin(T * 0.7) * 0.04); M.face.rotation.set(-b.mouthK * 0.12, Math.sin(T * 0.5) * 0.12, Math.sin(T * 0.8) * 0.05);
    const lift = 0.12 + w * 0.08 + b.mouthK * 0.45 + o * 0.35;
    M.slR.rotation.z = lift; M.slL.rotation.z = -lift;
    M.plR.position.set(o * 8, 1, 7.4); M.plR.rotation.z = -o * 0.9; M.plL.position.set(-o * 8, 1, 7.4); M.plL.rotation.z = o * 0.9;
    for (const p of b.parts) {
      const a = p.i / 6 * TAU + T * (b.enraged ? 0.5 : 0.32), r = 24 + Math.sin(T + p.i) * 3;
      orbit(p, Math.cos(a) * r, 2 + Math.sin(a) * r * 0.62, 8 + Math.sin(a * 2) * 6); p.mesh.rotation.set(0, T * 2 + p.i, a);
    }
  },
};

// ------------------------------------------------------------ NUE, the thunder chimera (Silva)
function nueGeos() {
  const C = { fur: '#6b4a2e', fur2: '#c9862f', dark: '#241d1c', mane: '#ded6c4', face: '#b5402f', horn: '#f0dfa0' };
  const body = [paint(loft([{ z: -34, pts: oval(5, 5) }, { z: -24, pts: oval(9, 9.5) }, { z: -8, pts: oval(8, 8.5) }, { z: 4, pts: oval(11, 11) }, { z: 10, pts: oval(7, 8) }]), C.fur2)];
  for (let i = 0; i < 6; i++) body.push(paint(new THREE.TorusGeometry(9.2 + Math.sin(i * 1.2) * 0.7, 1.0, 4, 14, Math.PI * 1.1).rotateZ(-0.16).translate(0, 0.6, -27 + i * 5), C.dark));
  for (const [x, z] of [[9, 3], [-9, 3], [8, -24], [-8, -24]]) {
    body.push(paint(new THREE.CylinderGeometry(3.6, 2.4, 14, 7).rotateX(0.35).translate(x * 1.15, -11, z + 2), C.fur));
    body.push(paint(new THREE.CylinderGeometry(2.4, 2.8, 9, 7).rotateX(-0.45).translate(x * 1.2, -20, z + 1.5), C.dark));
    for (let k = -1; k <= 1; k++) body.push(paint(new THREE.ConeGeometry(0.7, 4, 4).rotateX(1.9).translate(x * 1.2 + k * 1.5, -24.5, z + 6), C.horn));
  }
  const face = [paint(new THREE.SphereGeometry(8, 11, 8).scale(1, 1, 0.9), C.fur), paint(new THREE.SphereGeometry(6, 10, 7).scale(1, 0.95, 0.6).translate(0, -0.6, 5), C.face),
    paint(new THREE.BoxGeometry(8.6, 1.8, 2).translate(0, 3, 8), C.dark), ...both(ball(1.35, 1).translate(2.6, 1.2, 8.6), '#fff04a', 1), paint(new THREE.SphereGeometry(3.4, 8, 6).scale(1.2, 0.8, 0.8).translate(0, -3, 7.6), C.mane),
    ...both(new THREE.ConeGeometry(0.7, 3.6, 5).rotateX(Math.PI).translate(1.9, -5.4, 9.4), '#ffffff'), ...both(new THREE.ConeGeometry(1.3, 10, 5).rotateZ(-0.6).translate(6, 9, 0), C.horn)];
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; face.push(paint(new THREE.ConeGeometry(2, 10, 4).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 9.5, Math.sin(a) * 9.5, -2), i % 2 ? C.mane : C.fur)); }
  const plate = mergeGeometries([paint(new THREE.SphereGeometry(7.6, 8, 6, 0, Math.PI / 2, 0.5, 2).rotateY(Math.PI / 2 + Math.PI).translate(0, 0, 0), C.dark), paint(new THREE.BoxGeometry(0.8, 9, 0.8).translate(3.4, 0, 7), '#8cff5a', 1)]);
  const drum = mergeGeometries([paint(new THREE.CylinderGeometry(4.4, 4.4, 4, 12).rotateX(Math.PI / 2), C.face), paint(new THREE.CircleGeometry(3.6, 12).translate(0, 0, 2.1), '#c8ff6a', 1), paint(new THREE.TorusGeometry(4.4, 0.7, 5, 12).translate(0, 0, 2), C.horn), paint(new THREE.TorusGeometry(4.4, 0.7, 5, 12).translate(0, 0, -2), C.horn)]);
  const snake = mergeGeometries([paint(loft([{ z: -4, pts: oval(2, 1.8) }, { z: 0, pts: oval(3.8, 2.6) }, { z: 5, pts: oval(2.6, 1.6) }, { z: 7.4, pts: oval(1, 0.7) }]), '#3f7a3a'), ...both(ball(0.9, 1).translate(2.2, 1.8, 2.4), '#ff3a2a', 1), ...both(new THREE.ConeGeometry(0.4, 2.6, 4).rotateX(Math.PI).translate(1, -2.2, 5.6), '#ffffff'), paint(new THREE.TorusGeometry(3.6, 0.5, 4, 10).translate(0, 0, -2), '#c8ff6a', 1)]);
  return { body: { trunk: mergeGeometries(body), face: mergeGeometries(face), plR: plate, plL: mirrorX(plate) }, part: [drum, drum, drum, drum, snake], strut: strutGeo('#3f7a3a', ['#1f3a22', 0]) };
}
const NUE = {
  id: 'nue', hp: 165, hs: 140, hsOpen: 112, v: 34, roam: 30, bob: 5, partHp: 13, partR: 6, size: 22, pitch: 1.0, ramR: 16, pace: 0.9,
  glow: [2.2, 4.4, 0.7], ambient: '#1f2214', eyeCol: [5, 4.4, 0.6], eyeGlow: 3.4, rageTint: [1.2, 1.2, 0.7],
  introFrom: [300, 160, 90],
  geos: nueGeos, struts: 14, coreR: 3.8, core: V(0, -3, 9.5), head: V(0, 9, 12), muzzle: V(0, -3, 11), muzzleMesh: 'face', eyes: [V(2.6, 1.2, 9.6), V(-2.6, 1.2, 9.6)],
  hull: [[0, 9, 12, 9], [0, 0, -14, 12]],
  parts: [{}, {}, {}, {}, { r: 5.4 }],
  minion: ['wasp', 5], drops: ['shield', 'laser', 'bomb'],
  attacks: ['columns', 'ram', 'chorus', 'fan', 'minions'], rage: ['spiral', 'columns', 'ram'],
  animate(b, T, o) {
    const M = b.M;
    M.trunk.rotation.x = Math.sin(T * 1.7) * 0.05 - o * 0.2;
    M.face.position.set(0, 9 + o * 5, 13 + o * -3); M.face.rotation.set(-o * 0.4 - b.mouthK * 0.15, Math.sin(T * 1.1) * 0.15, Math.sin(T * 0.8) * 0.12);
    M.plR.position.set(o * 7, -3, 4 + o * 3); M.plR.rotation.y = o * 1.2; M.plL.position.set(-o * 7, -3, 4 + o * 3); M.plL.rotation.y = -o * 1.2;
    for (let i = 0; i < 4; i++) { const a = (0.18 + i / 3 * 0.64) * Math.PI + Math.sin(T * 0.8) * 0.12; orbit(b.parts[i], Math.cos(a) * 29, 2 + Math.sin(a) * 25, 0); b.parts[i].mesh.rotation.z = a + T; }
    const s = b.parts[4], tail = _p.set(0, 3, -33);
    orbit(s, Math.sin(T * 1.3) * 24, -14 + Math.sin(T * 1.9) * 7, 14 + Math.cos(T * 1.3) * 5); s.mesh.rotation.set(0, -Math.sin(T * 1.3) * 0.3, 0);
    if (s.state !== 'off') { const e = V(0, 0, 0).lerpVectors(tail, s.mesh.position, s.k); b.chain(tail.clone(), V(s.mesh.position.x * 1.7, -30, -16), e, 12, 3.4, 2); }
    if (b.phase !== 'dying' && Math.random() < 0.25) { const p = b.parts[(Math.random() * 4) | 0]; if (p.state === 'on') { _v.copy(p.pos).add(_v2.set(rand(-14, 14), rand(-14, 14), rand(-6, 6))); beam(p.pos, _v, 0.6, 3, 5, 1.2); } }
  },
};

// ------------------------------------------------------------ OROCHI, the eight-headed serpent (Ignia)
function orochiGeos() {
  const C = { scale: '#5a2320', scale2: '#8c3022', dark: '#1f1414', horn: '#d9c19a', hot: '#ff6a1a' };
  const mound = [paint(loft([{ z: -30, pts: oval(6, 5, 12) }, { z: -18, pts: oval(20, 13, 12) }, { z: 0, pts: oval(24, 15, 12) }, { z: 10, pts: oval(15, 11, 12) }]), C.scale)];
  for (let i = 0; i < 7; i++) mound.push(paint(new THREE.ConeGeometry(2.4, 9, 4).rotateX(-0.3).translate(Math.sin(i * 1.9) * 9, 14 - Math.abs(Math.sin(i * 1.9)) * 3, -24 + i * 4.4), C.horn));
  for (let i = 0; i < 5; i++) mound.push(paint(new THREE.TorusGeometry(22 - Math.abs(i - 2) * 2.6, 0.5, 4, 22).scale(1, 0.64, 1).translate(0, 0, -16 + i * 5), C.hot, 1));
  for (let i = 0; i < 3; i++) mound.push(paint(ball(6 - i, 0).translate(Math.sin(i * 2) * 14, -14 - i * 5, -8 - i * 6), C.dark));
  const plate = mergeGeometries([paint(new THREE.SphereGeometry(11, 8, 6, Math.PI, Math.PI / 2, 0.6, 1.9).scale(1, 0.9, 0.55), C.scale2), paint(new THREE.SphereGeometry(11.2, 5, 3, Math.PI * 1.15, 0.5, 1.2, 0.5).scale(1, 0.9, 0.55), C.hot, 0.8)]);
  const head = mergeGeometries([
    paint(loft([{ z: -5, pts: oval(3, 2.8, 8) }, { z: 0, pts: oval(4.6, 3.6, 8, 0.4) }, { z: 6, pts: oval(3.2, 2.2, 8, 0.2) }, { z: 10.5, pts: oval(1.8, 1.2, 8) }]), C.scale2),
    paint(loft([{ z: -2, pts: oval(3.2, 1.2, 8, -3) }, { z: 9, pts: oval(1.5, 0.7, 8, -2.8) }]).rotateX(0.16), C.scale),
    ...both(ball(1.1, 1).translate(2.9, 2.3, 3.4), '#ffd23a', 1), ...both(new THREE.ConeGeometry(0.9, 8, 5).rotateX(-1.1).translate(2.2, 5, -4), C.horn),
    ...both(new THREE.ConeGeometry(0.45, 2.6, 4).rotateX(Math.PI).translate(1.2, -1.8, 8.4), '#fff4dc'), paint(new THREE.BoxGeometry(3.4, 0.5, 6).translate(0, -1.8, 4.6), C.hot, 1)]);
  return { body: { mound: mergeGeometries(mound), plR: plate, plL: mirrorX(plate) }, part: head, strut: strutGeo(C.scale, [C.hot, 0.8], 8) };
}
const OROCHI = {
  id: 'orochi', hp: 190, hs: 158, hsOpen: 120, v: 24, roam: 12, bob: 3, partHp: 9, partR: 5.4, partCut: 0.03, size: 30, pitch: 0.55, ramR: 20, regrow: 34, pace: 0.85, deathN: 18,
  glow: [5, 1.6, 0.35], ambient: '#2a1210', rageTint: [1.5, 0.7, 0.6],
  introFrom: [360, 0, -60],
  geos: orochiGeos, struts: 64, coreR: 5, core: V(0, 0, 7), head: V(0, 4, 0), muzzle: V(0, 0, 13), eyes: [],
  hull: [[0, 0, -8, 18]],
  parts: Array.from({ length: 8 }, () => ({})),
  minion: ['seeker', 4], drops: ['shield', 'shield', 'bomb'],
  attacks: ['chorus', 'sweep', 'missiles', 'columns', 'lattice'], rage: ['spiral', 'minions', 'sweep'],
  animate(b, T, o) {
    const M = b.M;
    M.mound.rotation.z = Math.sin(T * 0.6) * 0.03;
    M.plR.position.set(o * 9, 0, 7); M.plR.rotation.y = o * 1.0; M.plL.position.set(-o * 9, 0, 7); M.plL.rotation.y = -o * 1.0;
    for (const p of b.parts) {
      const a = (p.i + 0.5) / 8 * Math.PI, sx = Math.cos(a), sy = Math.sin(a), w = T * 1.1 + p.i * 1.7;
      const hx = sx * 47 + Math.sin(w) * 5, hy = -2 + sy * 30 + Math.sin(w * 1.3) * 4, hz = 18 + Math.cos(w * 0.8) * 7 + (p.flash > 0.3 ? -4 : 0);
      const base = V(sx * 16, sy * 9, 0);
      orbit(p, lerp(base.x, hx, p.k), lerp(base.y, hy, p.k), lerp(base.z, hz, p.k));
      p.mesh.rotation.set(0.12 + Math.sin(w * 1.3) * 0.12, -sx * 0.45, Math.sin(w) * 0.15);
      if (p.state === 'off') { b.chain(base, V(sx * 22, sy * 16, 2), V(sx * 25, sy * 14 - 3, 5), 2, 3.6, 2.6); continue; }
      b.chain(base, V(hx * 0.75, hy + 14 - Math.abs(sx) * 6, -8), p.mesh.position.clone(), 7, 3.8, 2.4);
    }
  },
};

// ------------------------------------------------------------ KUUBOU, the void that eats stars (Amatera)
function kuubouGeos() {
  const C = { void: '#0b0a12', shell: '#2a2436', gold: '#d9a441', red: '#ff2a3a' };
  const shell = [];
  for (let i = 0; i < 26; i++) {   // a cracked sphere of plates around the void
    const y = 1 - (i + 0.5) / 26 * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    const n = V(Math.cos(a) * r, y, Math.sin(a) * r);
    if (n.z > 0.72) continue;
    const g = new THREE.CylinderGeometry(5.4, 6.4, 2.2, 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, n)).translate(n.x * 21, n.y * 21, n.z * 21);
    shell.push(paint(g, i % 4 === 0 ? C.gold : C.shell));
  }
  shell.push(paint(ball(19.5, 2), C.void));
  for (let i = 0; i < 6; i++) shell.push(paint(new THREE.TorusGeometry(20.2, 0.3, 4, 28).rotateY(i * Math.PI / 6), C.red, 0.8));
  const ring = (R, w, n, hex) => { const p = [paint(new THREE.TorusGeometry(R, w, 5, 48), hex), paint(new THREE.TorusGeometry(R, w * 0.4, 4, 48).translate(0, 0, w), C.red, 1)]; for (let i = 0; i < n; i++) { const a = i / n * TAU; p.push(paint(new THREE.BoxGeometry(w * 3.4, w * 5, w * 2.6).rotateZ(a).translate(Math.cos(a) * R, Math.sin(a) * R, 0), C.shell)); } return mergeGeometries(p); };
  // eyelids: two half domes in front of the eye
  const lid = mergeGeometries([paint(new THREE.SphereGeometry(12, 14, 5, 0, TAU, 0, Math.PI / 2).scale(1, 1, 0.7), C.shell), paint(new THREE.TorusGeometry(12, 0.7, 4, 24).rotateX(Math.PI / 2).scale(1, 1, 0.7), C.gold)]);
  const eye = mergeGeometries([paint(new THREE.TorusGeometry(8, 1.2, 6, 24), C.gold), paint(new THREE.TorusGeometry(6.2, 0.5, 4, 24).translate(0, 0, 0.6), C.red, 1)]);
  return { body: { shell: mergeGeometries(shell), r1: ring(33, 1.2, 10, C.gold), r2: ring(42, 0.9, 14, C.shell), r3: ring(51, 0.7, 18, C.gold), eye, lidT: lid, lidB: lid.clone().rotateX(Math.PI) },
    part: mergeGeometries([paint(new THREE.OctahedronGeometry(4.4, 0).scale(1, 1.4, 1), C.shell), paint(ball(2.4, 1).translate(0, 0, 2.4), C.red, 1), paint(new THREE.TorusGeometry(5.2, 0.5, 4, 16), C.gold), ...[0, 1, 2, 3].map(i => paint(new THREE.ConeGeometry(0.9, 5, 4).translate(0, 7, 0).rotateZ(i * Math.PI / 2), C.gold))]) };
}
const KUUBOU = {
  id: 'kuubou', hp: 230, hs: 178, hsOpen: 138, v: 28, roam: 16, bob: 3, partHp: 10, partR: 8, partCut: 0.03, size: 30, pitch: 0.42, ramR: 24, pace: 0.7, deathN: 24, regrow: 45, roarAt: 3.2,
  glow: [5, 0.7, 1.1], ambient: '#1a1420', metal: 0.6, rageTint: [1.5, 0.75, 0.9],
  introFrom: [620, 0, 28],
  geos: kuubouGeos, coreR: 5.6, core: V(0, 0, 18), head: V(0, 0, 10), muzzle: V(0, 0, 25), eyes: [],
  hull: [[0, 0, 0, 21]],
  parts: Array.from({ length: 6 }, () => ({})),
  minion: ['seeker', 5], drops: ['shield', 'shield', 'bomb', 'laser'],
  attacks: ['rings', 'spiral', 'chorus', 'sweep', 'columns', 'missiles'], rage: ['spiral', 'minions', 'ram', 'sweep', 'lattice'],
  animate(b, T, o) {
    const M = b.M, f = b.enraged ? 1.8 : 1;
    M.shell.rotation.set(0, Math.sin(T * 0.4) * 0.1, T * 0.12);
    M.r1.rotation.set(Math.sin(T * 0.7) * 0.5, Math.cos(T * 0.5) * 0.4, T * 0.5 * f);
    M.r2.rotation.set(1.1 + Math.sin(T * 0.4) * 0.25, T * 0.35 * f, 0);
    M.r3.rotation.set(-0.9 + Math.cos(T * 0.35) * 0.3, -T * 0.25 * f, 0.5);
    M.eye.position.z = 20.5; M.eye.rotation.z = -T;
    M.lidT.position.set(0, o * 1.5, 14.5); M.lidT.rotation.x = -o * 1.15; M.lidB.position.set(0, -o * 1.5, 14.5); M.lidB.rotation.x = o * 1.15;
    for (const p of b.parts) { const a = p.i / 6 * TAU - T * 0.26 * f; orbit(p, Math.cos(a) * 34, Math.sin(a) * 26, 14 + Math.sin(a * 2 + T) * 8); p.mesh.rotation.z = T * 1.5; }
    // the star's light spiralling into it
    const c = b.headPos;
    if (b.phase !== 'dying') for (let i = 0; i < 3; i++) { const a = T * 1.3 + i * TAU / 3; _v.copy(c).add(_v2.set(Math.cos(a) * 58, Math.sin(a) * 34, 0)); glow(_v, 5, 5, 2.6, 0.8, 0.5); beam(c, _v, 0.5, 1.6, 0.6, 0.25); }
  },
};

export const SPECS = { tsuchigumo: TSUCHIGUMO, yukionna: YUKIONNA, nue: NUE, orochi: OROCHI, kuubou: KUUBOU };
