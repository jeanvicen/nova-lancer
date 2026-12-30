// IBUKI — the lost Lancer commander, flown by the void (mission 4). A duel against a ship just like the player's:
// she shoots, rolls to deflect lasers, throws homing charges and dashes. startAce(onEvent) brings her in;
// onEvent('roll' | 'dash' | 'half' | 'down') feeds the stage's radio and scoring.
import * as THREE from 'three';
import { G, rand, clamp, damp, TAU, diff } from './core.js';
import { railToWorld, railFrame } from './world.js';
import { TARGETS, enemyShot, aimAtPlayer } from './weapons.js';
import { explode, glow, sparks, addShake, FX } from './fx.js';
import { buildShipModel } from './ship.js';
import { AudioSys } from './audio.js';
import { addMarker } from './hud.js';

const HP = 46;
const UP = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _f = new THREE.Vector3(), _p = new THREE.Vector3();

class Ace {
  constructor() {
    this.m = buildShipModel('ibuki'); this.root = this.m.group; this.root.scale.setScalar(1.7);
    this.pos = new THREE.Vector3();
    this.active = false;
    this.target = { pos: this.pos, radius: 6, alive: false, lockable: true, hittable: true, hit: (d, p, src) => this.hit(d, p, src) };
  }
  get alive() { return this.active && this.state !== 'down' && this.state !== 'leave'; }
  set(s) { this.state = s; this.st = 0; }
  start(onEvent) {
    this.onEvent = onEvent; this.active = true; this.engaged = false; this.set('enter');
    this.rel = -80; this.u = -30; this.v = 50; this.hp = HP; this.halved = false;
    this.roll = 0; this.rollT = 0; this.bank = 0; this.fireT = 2; this.moveT = 5; this.tu = 0; this.tv = 30; this.tt = 0; this.yaw = 0; this.hitOnce = false;
    this.root.visible = true; G.scene.add(this.root);
    this.target.alive = true; TARGETS.add(this.target);
    this.marker = addMarker(this.pos, 'IBUKI', '#ff4a5a');
  }
  engage() { this.engaged = true; this.fireT = 0.6; this.set('fight'); }
  retreat() { if (this.alive) { this.target.alive = false; this.marker.active = false; this.set('leave'); } }
  stop() {
    this.active = false; this.target.alive = false; TARGETS.delete(this.target); G.scene.remove(this.root);
    if (this.marker) this.marker.active = false;
  }
  hit(dmg, p, src) {
    if (!this.alive || !this.engaged || this.rel < 12) return 'none';
    if (this.rollT > 0 && src === 'laser') { sparks(p || this.pos, null, 6, [3, 5, 7], 28, 1); return 'armor'; }
    this.hp -= dmg * (src === 'bomb' ? 0.4 : 1);
    if (src === 'laser' && this.rollT < -1.6 && Math.random() < 0.16) this.doRoll();
    if (this.hp <= HP / 2 && !this.halved) { this.halved = true; this.onEvent?.('half'); }
    if (this.hp <= 0) {
      this.target.alive = false; this.marker.active = false; this.set('down');
      explode(this.pos, 1.6, { debris: 3 }); AudioSys.sfx('explodeM'); addShake(0.4);
      this.onEvent?.('down'); return 'kill';
    }
    return 'hit';
  }
  doRoll() { this.rollT = 0.7; AudioSys.sfx('boost', { pitch: 1.4, vol: 0.5 }); if (!this.saidRoll) { this.saidRoll = true; this.onEvent?.('roll'); } }
  update(dt) {
    if (!this.active) return;
    const P = G.player, T = G.time; this.st += dt; this.rollT -= dt;
    let gr = this.rel, gu = this.u, gv = this.v, k = 1.8, back = true;   // back: nose turned to the player
    const f = diff().fire * (this.halved ? 1.4 : 1);
    switch (this.state) {
      case 'enter': gr = 120; gu = 0; gv = 34; k = 1.1; back = this.rel > 70; break;
      case 'fight':
        this.tt -= dt;
        if (this.tt <= 0) { this.tt = rand(0.9, 1.7); this.tu = clamp(P.u * 0.6 + rand(-34, 34), -44, 44); this.tv = rand(12, 50); }
        gr = 86 + Math.sin(T * 0.7) * 16; gu = this.tu; gv = this.tv;
        this.fireT -= dt; this.moveT -= dt;
        if (this.fireT <= 0 && P.alive) {
          this.fireT = rand(0.5, 0.9) / f;
          const b = aimAtPlayer(this.pos, 250, 0.01);
          for (const a of this.halved ? [-0.05, 0, 0.05] : [-0.025, 0.025]) enemyShot(this.pos, b.clone().applyAxisAngle(UP, a), 'laser');
          AudioSys.sfx('enemyShot', { pitch: 1.3 });
        }
        if (this.moveT <= 0) { this.moveT = rand(4, 6) / f; this.set(Math.random() < 0.5 ? 'charge' : 'aim'); }
        break;
      case 'charge':
        gr = 110; gu = this.u; gv = this.v;
        glow(this.pos, 5 + this.st * 12, 4, 0.5, 0.8, 0.9);
        if (this.st > 1) {
          for (let i = 0; i < 4; i++) enemyShot(this.pos, aimAtPlayer(this.pos, 95, 0).add(_v.set((i % 2 ? 1 : -1) * 26, i < 2 ? 34 : -6, 0)), 'missile', { turn: 1.7 });
          AudioSys.sfx('missile'); this.set('fight');
        }
        break;
      case 'aim':
        gr = 125; gu = P.u; gv = P.v; k = 3.4; glow(this.pos, 7 + Math.sin(T * 40) * 2, 4, 0.6, 0.6, 0.9);
        if (this.st < dt * 1.5) AudioSys.sfx('warning', { vol: 0.5 });
        if (this.st > 1) { this.set('dash'); this.du = P.u; this.dv = P.v; this.hitOnce = false; this.onEvent?.('dash'); AudioSys.sfx('boost', { pitch: 1.3 }); }
        break;
      case 'dash':
        this.rel -= 190 * dt; gr = this.rel; gu = this.du; gv = this.dv; k = 6;
        if (!this.hitOnce && Math.abs(this.rel) < 6 && Math.hypot(P.u - this.u, P.v - this.v) < 6) { this.hitOnce = true; P.damage(16); addShake(0.6); }
        if (this.rel < -70) { this.set('enter2'); }
        break;
      case 'enter2': gr = 100; gu = this.u > 0 ? 36 : -36; gv = 44; k = 1.5; back = this.rel > 60; if (this.rel > 75) this.set('fight'); break;
      case 'down':
        gr = this.rel - 20; gv = this.v + 14; k = 1; this.roll += dt * 5;
        if (Math.random() < dt * 40) FX.smoke.spawn(this.pos.x, this.pos.y, this.pos.z, rand(-1, 1), rand(1, 3), rand(2, 6), 1.3, 1.2, 4.5, [0.13, 0.12, 0.13, 0.7], [0.3, 0.3, 0.32, 0], 1, { fadeIn: 0.05 });
        if (this.st > 3) { this.set('leave'); }
        break;
      case 'leave': gr = 560; gv = 130; k = 1; back = false; if (this.st > 4) { this.stop(); return; } break;
    }
    const u0 = this.u;
    this.rel = damp(this.rel, gr, k, dt); this.u = damp(this.u, gu, k, dt); this.v = damp(this.v, gv, k, dt);
    const s = G.rail.d + this.rel;
    railToWorld(s, this.u, this.v, this.pos); railFrame(s, _p, _f, null);
    const lat = dt > 0 ? (this.u - u0) / dt : 0;
    this.bank = damp(this.bank, clamp(-lat / 45, -1, 1), 5, dt);
    this.yaw = damp(this.yaw, back ? 1 : 0, 4, dt);
    this.root.position.copy(this.pos);
    this.root.rotation.set(0, Math.atan2(-_f.x, -_f.z) + this.yaw * Math.PI, 0);
    this.root.rotateZ((this.rollT > 0 ? (1 - this.rollT / 0.7) * TAU * 2 : 0) + this.roll + this.bank * (this.yaw > 0.5 ? -1 : 1));
    for (const fl of this.m.flames) { fl.material.uniforms.uTime.value = T; fl.material.uniforms.uPower.value = 1; fl.scale.z = 1.8; }
    for (const n of this.m.nozzles) { _v.copy(n).multiplyScalar(1.7).applyQuaternion(this.root.quaternion).add(this.pos); glow(_v, 3, 3.4, 0.4, 0.5, 0.9); }
    if (this.rollT > 0) glow(this.pos, 13, 1, 2, 3.4, 0.4);
  }
}
let ace = null;
export const getAce = () => ace || (ace = new Ace());
