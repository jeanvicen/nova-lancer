// MISSION 05 "TEMPESTADE ESMERALDA" — planet Silva, Kota's home: giant forest → the river under a thunderstorm → the
// village evacuation → the storm's eye and the chimera NUE.
import * as THREE from 'three';
import { G, rand, lerp, smoothstep, Simplex2, fbm2, ridged2, emit, after } from '../core.js';
import { scheduleProp, spawnProp } from '../props.js';
import { spawnEnemy, makeGroup, paint } from '../enemies.js';
import { mergeGeometries, railToWorld } from '../world.js';
import { beam, bigFlash, explode, glow } from '../fx.js';
import { AudioSys } from '../audio.js';
import { radio, tip, addMarker } from '../hud.js';
import { setWingStance } from '../wingmen.js';
import { D, vWing, snake, fromBehind, holders, ringOf, crossing, divers, turret } from '../level.js';
import { say, updateSeq, clearSeq, WING_REAR_AT, bossApproach, zones, valley, scatter, instances, jitter, lin } from './kit.js';

const zoneW = zones([['forest', 0], ['canyon', 3400], ['village', 6500], ['boss', 10200]], 700);
const _w = {}, _pw = {};
const N1 = new Simplex2(5101), N2 = new Simplex2(5202), N3 = new Simplex2(5303);
function pathX(d) {
  const w = zoneW(d, _pw);
  return w.forest * (70 * Math.sin(d * 0.0012) + 20 * Math.sin(d * 0.003)) + w.canyon * (115 * Math.sin((d - 3400) * 0.0019) + 30 * Math.sin(d * 0.0044)) + w.village * 46 * Math.sin(d * 0.0013) + w.boss * 40 * Math.sin(d * 0.001);
}
function terrainHeight(x, z) {
  const d = -z, adx = Math.abs(x - pathX(d)), w = zoneW(d, _w), n = N2.noise(x * 0.015, z * 0.015);
  const bank = smoothstep(26 + 8 * n, 58, adx);   // a river runs down the middle of the course
  let h = w.forest * (-4 + bank * (7 + 3 * n) + smoothstep(90, 420, adx) * 70 * (0.5 + 0.5 * fbm2(N1, x * 0.004, z * 0.004, 3)));
  if (w.canyon > 0.001) h += w.canyon * valley(adx + 8 * n, 60, 55, -4 + 2 * bank, 90 + 50 * fbm2(N3, x * 0.004, z * 0.004, 3));
  if (w.village > 0.001) h += w.village * (-3.5 + bank * 6.5 + smoothstep(110, 420, adx) * 60 * (0.55 + 0.45 * N1.noise(x * 0.004, z * 0.004)));
  if (w.boss > 0.001) h += w.boss * (-9 + 3 * n + smoothstep(230, 620, adx) * 90 * (0.6 + 0.4 * N1.noise(x * 0.003, z * 0.003)));
  const far = smoothstep(700, 1500, adx);
  return far > 0 ? h + far * 230 * ridged2(N3, x * 0.0012, z * 0.0012, 4) : h;
}
function faceColor(x, y, z, ny, out) {
  const j = jitter(x, z);
  const c = y < -1 ? lin('#2c4a3a') : y < 1.6 ? lin('#6a5a3c') : ny < 0.68 ? lin('#4d5647') : y > 150 ? lin('#5d7266') : N2.noise(x * 0.01, z * 0.01) > 0 ? lin('#2f6b34') : lin('#3d8040');
  return out.setRGB(c.r * j, c.g * j, c.b * j);
}
let G1 = null;
const geos = () => G1 || (G1 = {
  giant: mergeGeometries([paint(new THREE.CylinderGeometry(2.4, 4.2, 44, 8).translate(0, 22, 0), '#5a4530'), ...[[0, 48, 0, 13], [8, 42, 3, 9], [-8, 44, -4, 9], [2, 38, -9, 8], [0, 58, 0, 9]].map(([x, y, z, r], i) => paint(new THREE.IcosahedronGeometry(r, 1).scale(1.15, 0.6, 1.15).translate(x, y, z), i % 2 ? '#2f7a3a' : '#3f934a'))]),
  shroom: mergeGeometries([paint(new THREE.CylinderGeometry(0.6, 0.9, 6, 6).translate(0, 3, 0), '#cfd8b0'), paint(new THREE.SphereGeometry(3.4, 9, 5, 0, 6.3, 0, 1.6).scale(1, 0.6, 1).translate(0, 5.4, 0), '#58ffb0', 0.7)]),
  house: mergeGeometries([paint(new THREE.CylinderGeometry(0.5, 0.5, 9, 5).translate(4, 4, 4), '#5a4530'), paint(new THREE.CylinderGeometry(0.5, 0.5, 9, 5).translate(-4, 4, 4), '#5a4530'), paint(new THREE.CylinderGeometry(0.5, 0.5, 9, 5).translate(4, 4, -4), '#5a4530'), paint(new THREE.CylinderGeometry(0.5, 0.5, 9, 5).translate(-4, 4, -4), '#5a4530'), paint(new THREE.BoxGeometry(12, 6, 12).translate(0, 11, 0), '#b8895a'), paint(new THREE.ConeGeometry(10.5, 8, 4).rotateY(Math.PI / 4).translate(0, 18, 0), '#7a3b30'), paint(new THREE.BoxGeometry(12.3, 2, 3).translate(0, 11, 0), '#ffd07a', 1), paint(new THREE.BoxGeometry(3, 2, 12.3).translate(0, 11, 0), '#ffd07a', 1)]),
});
const WORLD = { pathX, terrainHeight };
function decorate(ci, KIT) {
  const list = [], w = zoneW(ci * KIT.CHUNK + 80, {}), g = geos(), dry = (h) => h > 1.4 && h < 170;
  instances(list, g.giant, KIT.decoMat, scatter(ci, KIT, WORLD, { n: Math.round(26 * (w.forest + w.canyon * 0.8 + w.village * 0.5 + w.boss * 0.5)), near: 62, far: 430, seed: 1, keep: dry, scale: [0.6, 1.6], tilt: 0.08 }));
  instances(list, KIT.treeGeo, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 46, near: 50, far: 330, seed: 2, keep: dry, scale: [0.9, 2.2] }));
  instances(list, g.shroom, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 16, near: 44, far: 170, seed: 3, keep: dry, scale: [0.5, 1.7] }));
  if (w.village > 0.4) instances(list, g.house, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 12, near: 58, far: 160, seed: 4, keep: (h) => h > 1.4 && h < 40, scale: [0.8, 1.4] }));
  return list;
}
const BASE = { waterDeep: '#0c2c2a', waterScatter: '#2a6a50', fogHeight: 0.0012, fogFalloff: 0.012, sunDisc: 8 };
const PALETTES = {
  dawn: { ...BASE, zenith: '#3f7a8c', mid: '#8fc0a8', horizon: '#e8e0a0', fog: '#a9c9a0', sun: '#fff0b8', cloud: '#f2f8e4', cloudShadow: '#6f9088', hemiSky: '#a8d4c4', hemiGround: '#4a6a3c', light: '#fff0c4', sunElev: 20, sunAz: -40, sunLight: 2.7, fogDensity: 0.0008, fogStart: 200, glow: 0.36, cloudCover: 0.5, hemi: 1, stars: 0, exposure: 0.92, bloom: 0.44, env: 0.8 },
  storm: { ...BASE, zenith: '#152a2c', mid: '#2f5a50', horizon: '#6f9a6a', fog: '#35564a', sun: '#cfe8c0', cloud: '#5c7c70', cloudShadow: '#101c1e', hemiSky: '#6fa090', hemiGround: '#2a4432', light: '#c4e4cc', sunElev: 26, sunAz: -30, sunLight: 1.5, fogDensity: 0.0013, fogStart: 160, glow: 0.24, cloudCover: 0.95, hemi: 1.2, stars: 0, exposure: 1.02, bloom: 0.52, env: 0.8 },
  eye: { ...BASE, zenith: '#0c1c2c', mid: '#2a6a5c', horizon: '#b4d86a', fog: '#3f6a54', sun: '#eaffb0', cloud: '#88b088', cloudShadow: '#14242a', hemiSky: '#8cc0a0', hemiGround: '#30503a', light: '#dcf4b8', sunElev: 12, sunAz: -28, sunLight: 1.9, fogDensity: 0.0009, fogStart: 200, glow: 0.4, cloudCover: 0.8, hemi: 1.2, stars: 0.2, exposure: 1.04, bloom: 0.56, env: 0.85 },
};
const KEYS = [{ at: 0, name: 'dawn' }, { at: 2500, name: 'dawn' }, { at: 3800, name: 'storm' }, { at: 9600, name: 'storm' }, { at: 10900, name: 'eye' }];

// ============================================================ Evacuation transports
// Three slow transports cross ahead with seekers on their tail; every one that gets away is worth points.
function transport(i) {
  const s0 = D() + 560, run = G.run;
  const m = getShuttle(i); m.visible = true; G.scene.add(m);
  const pos = m.position, u = (i - 1) * 30;
  const T = { m, s: s0, u, v: 30 + (i % 2) * 10, gone: false, anchor: { s: s0, u, v: 30, gone: false }, done: false, t: 0, marker: addMarker(pos, 'TRANSPORTE', '#8cffb0') };
  const group = makeGroup(() => { if (T.done) return; T.done = true; T.marker.active = false; run.saved = (run.saved || 0) + 1; emit('bonus', 2000, pos.clone(), 'RESGATE +2000'); if (run.saved === 1) radio('kota', 'Isso! Eles estão a salvo! Valeu, comandante!', { prio: 1 }); });
  for (let k = 0; k < 3; k++) spawnEnemy(k ? 'wasp' : 'interceptor', 'chase', { anchor: T.anchor, back: 20 + k * 9, ou: (k - 1) * 8, ov: (k - 1) * 3, ph: k + i, s: s0 - 30, u, v: 34 }, { group, noFire: true });
  T.group = group; TR.push(T);
}
const TR = [], SH = [];
function getShuttle(i) {
  if (!SH[i]) {
    SH[i] = new THREE.Mesh(mergeGeometries([paint(new THREE.CapsuleGeometry(3, 11, 4, 9).rotateX(Math.PI / 2), '#dfe6dc'), paint(new THREE.BoxGeometry(17, 0.6, 5).translate(0, 0.6, 2), '#5aa86a'), paint(new THREE.BoxGeometry(0.6, 5, 4).translate(0, 4, 6), '#5aa86a'), paint(new THREE.BoxGeometry(6.2, 0.7, 7).translate(0, 0.8, -1), '#ffe08a', 1), ...[-6, 6].map(x => paint(new THREE.CylinderGeometry(1.1, 1.3, 5, 8).rotateX(Math.PI / 2).translate(x, 0, 3), '#4c5a52'))]), shuttleMat());
  }
  return SH[i];
}
let _sm = null; const shuttleMat = () => _sm || (_sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }));
function updateTransports(dt) {
  for (let i = TR.length - 1; i >= 0; i--) {
    const T = TR[i]; T.t += dt;
    const target = T.done || T.t > 13 ? 700 : 170 + (i % 3) * 22;
    T.s += (G.rail.speed + (target - (T.s - G.rail.d)) * 0.5) * dt;
    if (T.done || T.t > 13) T.v += 14 * dt;
    if (T.t > 13 && !T.done) { T.done = true; T.anchor.gone = true; T.marker.active = false; }
    T.anchor.s = T.s; T.anchor.u = T.u + Math.sin(T.t * 0.9 + T.u) * 10; T.anchor.v = T.v + Math.sin(T.t * 1.3) * 3;
    railToWorld(T.s, T.anchor.u, T.anchor.v, T.m.position); T.m.rotation.z = Math.cos(T.t * 0.9 + T.u) * -0.2;
    glow(T.m.position, 9, 0.6, 2.2, 1.2, 0.35);
    if (T.t > 20) { G.scene.remove(T.m); TR.splice(i, 1); }
  }
}
function clearTransports() { for (const T of TR) { G.scene.remove(T.m); T.marker.active = false; } TR.length = 0; }

function script(at) {
  at(100, () => radio('kota', 'Silva… minha casa. Ainda dá tempo. TEM que dar tempo!', { hold: 1.6 }));
  at(520, () => radio('gantetsu', 'Respire, Kota. Raiva faz a gente errar o tiro.'));
  at(WING_REAR_AT, () => setWingStance('rear', 0.5));
  at(600, () => { vWing('wasp', 7, 720, 24, { speed: 36 }); radio('rio', 'Vespas mecânicas, em enxame! São frágeis, mas muito rápidas!', { prio: 1 }); });
  at(1050, () => snake('wasp', 9, 680, 12, 22, { au: 30 }));
  at(1450, () => { turret(1960, -42); turret(2040, 44); });
  at(1800, () => { fromBehind('wasp', 7); });
  at(2250, () => { holders('raptor', 2, 165); crossing('wasp', 6, 230, 1, 30); });
  at(2700, () => { spawnEnemy('crawler', 'walk', { s: D() + 700, u: -44, au: 4 }); spawnEnemy('crawler', 'walk', { s: D() + 780, u: 44, au: 4 }); holders('carrier', 1, 150, { carry: 'laser', carryIndex: 0, stay: 8, v: 28 }); });
  at(3300, () => say(['rio', 'Frente de tempestade! Os raios caem onde a luz aparece primeiro: não fique em cima dela!'], ['tsumuji', 'Ora, ora. Os Lancer. Que tempinho, hein?', { hold: 0.6 }], ['kota', 'KAMAITACHI!? Vocês estão atacando a MINHA CASA!?'], ['kiri', 'Atacando? Ninguém nos disse que havia gente morando aqui.', { hold: 0.8 }]));
  at(3700, () => { divers('wasp', 7); });
  at(4150, () => { holders('bulwark', 1, 150, { stay: 10, v: 28, carry: 'bomb', carryIndex: 0 }); });
  at(4600, () => { ringOf('wasp', 10, 190, { r: 22, v: 28 }); });
  at(5000, () => { vWing('interceptor', 5, 700, 26); for (let i = 0; i < 3; i++) spawnEnemy('seeker', 'seek', { s: D() + 800, u: (i - 1) * 28, v: 30, wait: 1 + i * 0.7 }); });
  at(5500, () => { fromBehind('interceptor', 6); });
  at(5900, () => say(['hari', 'Irmão… o patrão mandou queimar a vila. Com todo mundo dentro.'], ['tsumuji', '…Isso não estava no contrato. Kamaitachi, meia-volta. Hoje a gente trabalha de graça.', { hold: 1 }], ['gantetsu', 'Mercenários com princípios. Vivendo e aprendendo.']));
  at(6500, () => { say(['hou', 'A vila de Kota está à frente! Proteja os transportes de evacuação!', { prio: 2 }]); tip('Derrube os inimigos que perseguem os TRANSPORTES', 6); });
  at(6750, () => { transport(0); after(1.4, () => transport(1)); after(2.8, () => transport(2)); });
  at(8300, () => { turret(8820, -56, { type: 'aagun' }); turret(8900, 56, { type: 'aagun' }); vWing('wasp', 7, 700, 28, { speed: 34 }); });
  at(8650, () => { spawnEnemy('gunship', 'flyby', { s: D() + 900, dist: 250, enter: 4, close: 3, u0: 80, su: -8, v: 42, life: 18 }, { carry: 'bomb' }); });
  at(9150, () => { crossing('wasp', 8, 230, -1, 30); crossing('interceptor', 4, 250, 1, 20); });
  at(9550, () => { holders('bulwark', 2, 160, { stay: 9, v: 30 }); });
  at(9950, () => { ringOf('wasp', 9, 190, { r: 24, v: 30 }); holders('carrier', 1, 150, { carry: 'shield', carryIndex: 0, v: 16 }); radio('kota', 'A vila esvaziou! Todo mundo saiu!'); });
  bossApproach(at, 'rio', 'O centro da tempestade está vindo até nós… ela está VIVA!');

  scheduleProp('ring', 1150, { u: 8, v: 22 });
  for (const [s, u, h] of [[1500, -24, 70], [1640, 20, 80], [2120, 0, 64], [2520, 28, 90], [2600, -26, 80], [3060, 6, 66], [4320, -22, 80], [4420, 24, 90], [5200, 0, 60], [5760, -28, 90]]) scheduleProp('spire', s, { style: 'trunk', u, h, r: 9 });
  scheduleProp('lintel', 1880, { style: 'trunk', v: 34 }); scheduleProp('ring', 1880, { u: 0, v: 16 }); scheduleProp('lintel', 2860, { style: 'trunk', v: 18 }); scheduleProp('ring', 2860, { kind: 'gold', u: 0, v: 50 });
  for (let i = 0; i < 9; i++) scheduleProp('geyser', 3900 + i * 210, { style: 'bolt', u: [0, -26, 24, 10, -14, 30, -30, 4, 20][i], phase: i * 0.7, period: 2.4 });
  scheduleProp('lintel', 4760, { style: 'trunk', v: 40 }); scheduleProp('fragment', 4760, { u: -30, v: 12 }); scheduleProp('ring', 4900, { u: 0, v: 26 });
  scheduleProp('ring', 6100, { kind: 'check', u: 0, v: 24 }); scheduleProp('ring', 7200, { u: -16, v: 20 }); scheduleProp('ring', 8100, { u: 14, v: 34 });
  for (let i = 0; i < 6; i++) scheduleProp('geyser', 8700 + i * 230, { style: 'bolt', u: [-20, 18, 0, 28, -28, 6][i], phase: i * 0.9, period: 2.2 });
  scheduleProp('spire', 9000, { style: 'trunk', u: 26, h: 80, r: 9 }); scheduleProp('spire', 9420, { style: 'trunk', u: -26, h: 90, r: 9 }); scheduleProp('lintel', 9800, { style: 'trunk', v: 28 });
  scheduleProp('ring', 9800, { kind: 'gold', u: 0, v: 54 }); scheduleProp('ring', 10300, { u: 0, v: 26 });
}
let bolt = 4;
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function weather(dt) {
  const w = zoneW(G.rail.d, _w), k = Math.max(w.canyon, w.village, w.boss), c = G.camera.position;
  if (k < 0.2) return;
  for (let i = 0; i < 12; i++) { _a.set(c.x + rand(-45, 45), c.y + rand(-14, 34), c.z - rand(18, 110)); _b.copy(_a); _b.y -= 7; _b.x -= 1.4; beam(_a, _b, 0.05, 0.25 * k, 0.36 * k, 0.32 * k); }
  bolt -= dt;
  if (bolt < 0) { bolt = rand(4, 9); bigFlash(0.16 * k, [0.8, 1, 0.85]); AudioSys.sfx('explodeL', { pitch: 0.45, vol: 0.3 }); }
}
export default {
  id: 'emerald', no: 5, title: 'TEMPESTADE ESMERALDA', place: 'PLANETA SILVA', sub: 'PLANETA SILVA · TERRA NATAL DE KOTA', resultSub: 'PLANETA SILVA · EVACUAÇÃO CONCLUÍDA',
  music: 'stage5', bossAt: 10750, checkpoints: [0, 6050, 10900], wingRearAt: WING_REAR_AT,
  world: { zoneW, pathX, terrainHeight, faceColor, decorate, palettes: PALETTES, paletteKeys: KEYS },
  script,
  onSetup() { clearSeq(); clearTransports(); }, onExit() { clearSeq(); clearTransports(); },
  onUpdate(dt) { updateSeq(); updateTransports(dt); if (dt > 0) weather(dt); },
  warm: () => [getShuttle(0)],
  boss: {
    id: 'nue', en: 'NUE', title: 'FERA MECÂNICA · NUE', bar: 'FERA MECÂNICA NUE', bannerAt: 4.2,
    introLines: [
      { who: 'nue', text: 'HYOOO… hyooo… O trovão tem fome!', hold: 0.8 },
      { who: 'kota', text: 'Cara de macaco, corpo de tigre, rabo de cobra… escolhe UM bicho, pelo amor!', hold: 0.6 },
      { who: 'gantetsu', text: 'A Nue. Destrua os tambores do trovão e a cobra da cauda.', hold: 0.8 },
    ],
  },
  onBossPhase(p) {
    if (p === 1) radio('rio', 'Quatro tambores e a cauda! Cuidado com os raios marcados no ar!', { prio: 1 });
    if (p === 2) radio('kota', 'O peito abriu! Pela minha casa… FOGO!', { prio: 2 });
    if (p === 3) { radio('nue', 'HYOOOOO! Queimem! QUEIMEM!', { prio: 2, hold: 1 }); after(2.5, () => { if (G.state === 'play') { radio('tsumuji', 'Presente dos Kamaitachi! Não se acostumem!', { prio: 1 }); spawnProp('item', G.rail.d + 380, { kind: 'shield', u: 0, v: 26 }); } }); }
  },
  onBossCharge() { if (!G.run.sc) { G.run.sc = true; radio('gantetsu', 'Investida! Saia da linha!', { prio: 2, hold: 1 }); } },
  onBossDying() { radio('nue', 'Hyo… o céu… ficou… limpo…', { prio: 2, hold: 0.8 }); }, onBossPartDown(left) { if (left === 2) radio('rio', 'Faltam só dois!', { prio: 1 }); },
  onClear() {
    after(1.6, () => radio('kota', 'A chuva… parou. Mãe, pai… tá tudo bem agora.', { prio: 2, hold: 1 }));
    after(4.6, () => radio('tsumuji', 'Lancer. O patrão forja algo enorme em Ignia. De nada.', { prio: 1, hold: 1.2 }));
  },
  onFragment() { radio('kota', 'Achei esse brilho na floresta quando era criança! Era um fragmento o tempo todo!?', { prio: 1 }); },
  absent: () => [], rank: { S: 135, A: 105, B: 72, medal: 120 },
  resultNote: (run) => `Transportes salvos <b>${run.saved || 0}/3</b>` + (run.gotFrag ? '　fragmento da lança <b>obtido</b>' : ''),
  map: { target: 'silva' },
  briefing: {
    lines: [
      { who: 'kota', text: 'Silva é só floresta e gente boa. Não tem nada lá pra máquina nenhuma querer!' },
      { who: 'rio', text: 'Tem, sim. Uma tempestade artificial está drenando a energia do planeta inteiro.' },
      { who: 'hou', text: 'Os moradores estão evacuando em três transportes desarmados. Eles são a prioridade.' },
      { who: 'gantetsu', text: 'Kota. Fique na formação. É assim que a gente salva todo mundo.' },
      { who: 'kota', text: '…Entendido. Conto com você, comandante!' },
    ],
    objective: 'Proteja a evacuação de Silva e destrua o centro da tempestade',
  },
  talk: [
    { who: 'kota', text: 'Minha avó fez marmita pra todo mundo. Não aceito “não” como resposta.' },
    { who: 'tsumuji', text: 'Esquadrão Lancer, aqui é Tsumuji. Rasgamos o contrato. O patrão não paga pra lutar: paga pra apagar.' },
    { who: 'hari', text: 'Ele se chama Kuubou. Não é uma pessoa. Ele fala direto dentro da cabeça da gente…' },
    { who: 'rio', text: 'O esqueleto roubado no Sargaço está em Ignia, no planeta-forja. Estão dando carne a ele.' },
    { who: 'gantetsu', text: 'E Ibuki?' },
    { who: 'kiri', text: 'A piloto vermelha guarda a forja. Se querem salvá-la, é agora ou nunca.' },
    { who: 'hou', text: 'Então está decidido. Próximo alvo: Ignia!' },
  ],
};
