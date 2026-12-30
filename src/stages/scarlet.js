// MISSION 06 "FORJA ESCARLATE" — planet Ignia: a sea of lava → the volcanic gorge → the forge where the stolen skeleton
// was given flesh → the eight-headed OROCHI. Ibuki is freed here.
import * as THREE from 'three';
import { G, rand, lerp, smoothstep, Simplex2, fbm2, ridged2, emit, after } from '../core.js';
import { scheduleProp, spawnProp } from '../props.js';
import { spawnEnemy, paint } from '../enemies.js';
import { mergeGeometries } from '../world.js';
import { FX } from '../fx.js';
import { radio, tip } from '../hud.js';
import { setWingStance, kotaOr } from '../wingmen.js';
import { crossView } from '../flyby.js';
import { D, vWing, snake, fromBehind, holders, ringOf, crossing, divers, turret, mine } from '../level.js';
import { say, updateSeq, clearSeq, WING_REAR_AT, bossApproach, zones, valley, scatter, instances, jitter, lin } from './kit.js';

const zoneW = zones([['sea', 0], ['gorge', 3000], ['forge', 6300], ['boss', 10300]], 600);
const _w = {}, _pw = {};
const N1 = new Simplex2(6101), N2 = new Simplex2(6202), N3 = new Simplex2(6303);
function pathX(d) {
  const w = zoneW(d, _pw);
  return w.sea * (64 * Math.sin(d * 0.0012 + 2)) + w.gorge * (120 * Math.sin((d - 3000) * 0.0019) + 32 * Math.sin(d * 0.0045)) + w.forge * 30 * Math.sin(d * 0.0012);
}
function terrainHeight(x, z) {
  const d = -z, adx = Math.abs(x - pathX(d)), w = zoneW(d, _w), n = N2.noise(x * 0.018, z * 0.018);
  let h = 0;
  if (w.sea > 0.001) { const isl = smoothstep(0.05, 0.4, fbm2(N1, x * 0.004, z * 0.004, 3)); h += w.sea * (-9 + isl * (12 + smoothstep(55, 260, adx) * 80 * ridged2(N3, x * 0.005, z * 0.005, 3))); }
  if (w.gorge > 0.001) h += w.gorge * valley(adx + 8 * n, 57 + 9 * Math.sin(d * 0.003), 34, -6 + 4 * smoothstep(20, 50, adx), 112 + 60 * ridged2(N3, x * 0.004, z * 0.004, 3));
  if (w.forge > 0.001) h += w.forge * (-5 + smoothstep(48, 52, adx) * 8 + smoothstep(104, 110, adx) * 12 + smoothstep(210, 216, adx) * 34);
  if (w.boss > 0.001) h += w.boss * (-10 + 3 * n + smoothstep(240, 600, adx) * 130 * ridged2(N1, x * 0.0024, z * 0.0024, 3));
  const far = smoothstep(700, 1500, adx);
  return far > 0 ? h + far * 330 * ridged2(N3, x * 0.0012, z * 0.0012, 4) : h;
}
function faceColor(x, y, z, ny, out) {
  const j = jitter(x, z), w = zoneW(-z, _w);
  let c = y < 1.5 ? lin('#6a2a18') : ny < 0.7 ? (Math.abs(Math.floor(y / 14)) % 3 === 0 ? lin('#4a2a26') : lin('#2e2426')) : y > 170 ? lin('#5a3c36') : lin('#3a2e2e');
  if (w.forge > 0.5 && ny > 0.9 && y > 1) c = lin('#403638');
  return out.setRGB(c.r * j, c.g * j, c.b * j);
}
let G1 = null;
const geos = () => G1 || (G1 = {
  vent: mergeGeometries([paint(new THREE.ConeGeometry(8, 14, 7, 1, true).translate(0, 6, 0), '#2e2426'), paint(new THREE.CylinderGeometry(2.6, 2.9, 1, 7).translate(0, 12.4, 0), '#ff7a2a', 1)]),
  crag: mergeGeometries([paint(new THREE.CylinderGeometry(1.8, 3.2, 20, 6).translate(0, 10, 0), '#352b2c'), paint(new THREE.CylinderGeometry(1.4, 2.4, 13, 6).translate(3.4, 6, 1), '#2a2223'), paint(new THREE.CylinderGeometry(1.4, 2.2, 9, 6).translate(-3, 4, 1.6), '#3f3334')]),
  plant: mergeGeometries([paint(new THREE.BoxGeometry(20, 24, 20).translate(0, 12, 0), '#362b2e'), paint(new THREE.CylinderGeometry(3.4, 4, 40, 9).translate(-4, 30, 3), '#4a3a3a'), paint(new THREE.CylinderGeometry(3, 3.4, 28, 9).translate(5, 26, -4), '#443436'), paint(new THREE.TorusGeometry(3.5, 0.7, 4, 10).rotateX(Math.PI / 2).translate(-4, 50, 3), '#ff7a2a', 1), paint(new THREE.BoxGeometry(20.5, 1.6, 12).translate(0, 8, 0), '#ff6a1a', 1), paint(new THREE.BoxGeometry(12, 1.6, 20.5).translate(0, 16, 0), '#ffae4a', 1)]),
});
const WORLD = { pathX, terrainHeight };
function decorate(ci, KIT) {
  const list = [], w = zoneW(ci * KIT.CHUNK + 80, {}), g = geos(), dry = (h) => h > 0.6;
  instances(list, g.crag, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 26, near: 54, far: 460, seed: 1, keep: dry, scale: [0.6, 2.4], tilt: 0.2 }));
  if (w.forge < 0.6) instances(list, g.vent, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 9, near: 60, far: 420, seed: 2, keep: dry, scale: [0.6, 2] }));
  if (w.forge > 0.3) instances(list, g.plant, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 16, near: 72, far: 280, seed: 3, scale: [0.7, 1.7], tall: [0.7, 1.6], sink: 2 }));
  return list;
}
const BASE = { waterDeep: '#a02a08', waterScatter: '#ff6a1c', stars: 0, fogHeight: 0.0014, fogFalloff: 0.011, sunDisc: 13 };
const PALETTES = {
  ash: { ...BASE, zenith: '#2a1a24', mid: '#7a3a30', horizon: '#ff8a4a', fog: '#8a4030', sun: '#ffb070', cloud: '#a06050', cloudShadow: '#1e1216', hemiSky: '#c07a68', hemiGround: '#a0401c', light: '#ffb88a', sunElev: 12, sunAz: -38, sunLight: 2.2, fogDensity: 0.0009, fogStart: 200, glow: 0.46, cloudCover: 0.75, hemi: 1.2, exposure: 1, bloom: 0.52, env: 0.75 },
  forge: { ...BASE, zenith: '#160f18', mid: '#4a2228', horizon: '#e0542a', fog: '#5a2620', sun: '#ff8a4a', cloud: '#6a3a34', cloudShadow: '#120a0e', hemiSky: '#a86458', hemiGround: '#b0481c', light: '#ffa878', sunElev: 18, sunAz: -28, sunLight: 1.9, fogDensity: 0.0011, fogStart: 180, glow: 0.36, cloudCover: 0.9, hemi: 1.3, exposure: 1.06, bloom: 0.6, env: 0.75 },
  hell: { ...BASE, zenith: '#1a0a12', mid: '#6a1c22', horizon: '#ff5a24', fog: '#6a2018', sun: '#ff7a3a', cloud: '#8a3426', cloudShadow: '#14080a', hemiSky: '#b85a4a', hemiGround: '#c04a18', light: '#ff9a68', sunElev: 8, sunAz: -26, sunLight: 2.1, fogDensity: 0.0008, fogStart: 210, glow: 0.5, cloudCover: 0.7, hemi: 1.3, stars: 0.2, exposure: 1.05, bloom: 0.6, env: 0.8 },
};
const KEYS = [{ at: 0, name: 'ash' }, { at: 5600, name: 'ash' }, { at: 6900, name: 'forge' }, { at: 9800, name: 'forge' }, { at: 11000, name: 'hell' }];

function script(at) {
  at(120, () => radio('hou', 'Ignia, o planeta-forja. O esqueleto roubado está no coração da fundição.', { hold: 1.8 }));
  at(500, () => kotaOr('Tá quente! Dá pra fritar um ovo no meu capacete!', 'rio', 'Temperatura do casco subindo. Não toquem na lava.'));
  at(WING_REAR_AT, () => setWingStance('rear', 0.5));
  at(620, () => vWing('raptor', 5, 740, 26));
  at(1050, () => { radio('rio', 'Erupções à frente! O brilho no chão avisa onde vão subir!', { prio: 1 }); snake('dart', 7, 700, 0, 26); });
  at(1500, () => { for (let i = 0; i < 5; i++) spawnEnemy('seeker', 'seek', { s: D() + 780 + i * 40, u: (i - 2) * 22, v: 18 + (i % 2) * 18, wait: 0.7 + i * 0.5 }); });
  at(1950, () => { holders('bulwark', 2, 155, { stay: 9, v: 26, carry: 'bomb', carryIndex: 0 }); });
  at(2450, () => { fromBehind('interceptor', 6); });
  at(2800, () => { holders('carrier', 1, 150, { carry: 'laser', carryIndex: 0, stay: 8, v: 26 }); crossing('wasp', 8, 230, 1, 30); });
  at(3150, () => say(['ibuki', '…Não… avancem. Eu não… consigo… parar minhas mãos.', { hold: 1 }], ['gantetsu', 'Ibuki! Aguente firme! Desta vez sou eu que vou buscar você!', { hold: 0.8 }]));
  at(3500, () => { turret(4000, -28); turret(4080, 28); });
  at(3850, () => { ringOf('wasp', 9, 190, { r: 22, v: 28 }); });
  at(4300, () => { divers('raptor', 4); });
  at(4750, () => { spawnEnemy('gunship', 'flyby', { s: D() + 900, dist: 250, enter: 4, close: 3, u0: 70, su: -7, v: 42, life: 18 }, { carry: 'bomb' }); });
  at(5250, () => { snake('interceptor', 7, 700, 14, 28); });
  at(5650, () => { fromBehind('raptor', 4); for (let i = 0; i < 7; i++) mine(6060 + i * 45, rand(-30, 30), rand(12, 42)); });
  at(6450, () => { say(['rio', 'Entramos na forja! As prensas têm ritmo: conte e atravesse!']); tip('As PRENSAS sobem e descem: passe por cima ou por baixo no tempo certo', 6); });
  at(6700, () => { vWing('dart', 7, 700, 28, { speed: 34 }); });
  at(7150, () => { spawnEnemy('crawler', 'walk', { s: D() + 640, u: -28, au: 6 }); spawnEnemy('crawler', 'walk', { s: D() + 720, u: 28, au: 6 }); });
  at(7500, () => { holders('bulwark', 2, 160, { stay: 9, v: 28 }); });
  at(7950, () => { turret(8460, -56, { type: 'aagun' }); turret(8540, 56, { type: 'aagun' }); crossing('interceptor', 6, 230, -1, 28); });
  at(8400, () => { radio('tsumuji', 'Kamaitachi na área! A gente segura a retaguarda de vocês!', { prio: 1 }); crossView('ibuki', { dist: 260, dur: 2 }); spawnProp('item', D() + 500, { kind: 'bomb', u: 10, v: 24 }); });
  at(8850, () => { fromBehind('wasp', 8); });
  at(9250, () => { vWing('raptor', 5, 700, 30); for (let i = 0; i < 3; i++) spawnEnemy('seeker', 'seek', { s: D() + 800, u: (i - 1) * 26, v: 30, wait: 1 + i * 0.6 }); });
  at(9800, () => { ringOf('interceptor', 8, 190, { r: 24, v: 30 }); holders('carrier', 1, 150, { carry: 'shield', carryIndex: 0, v: 16 }); });
  bossApproach(at, 'gantetsu', 'A lava está se erguendo… cabeças. Uma, duas… OITO.');

  scheduleProp('ring', 1150, { u: 0, v: 26 });
  for (let i = 0; i < 9; i++) scheduleProp('geyser', 1300 + i * 190, { u: [-14, 18, 0, -28, 26, 8, -8, 30, -22][i], phase: i * 0.8, period: 2.6 });
  scheduleProp('worm', 2350, { style: 'lava', dir: 1, h: 58 }); scheduleProp('ring', 2100, { kind: 'gold', u: 38, v: 50 }); scheduleProp('ring', 2900, { u: 0, v: 24 });
  for (const [s, u, h] of [[3350, -24, 80], [3430, 22, 70], [3760, 0, 54], [4180, 28, 90], [4180, -28, 90], [4620, -8, 70], [5080, 24, 90], [5140, -24, 60], [5500, 4, 60]]) scheduleProp('spire', s, { style: 'basalt', u, h });
  scheduleProp('lintel', 3960, { style: 'basalt', v: 30 }); scheduleProp('ring', 3960, { u: 0, v: 14 }); scheduleProp('worm', 4900, { style: 'lava', dir: -1, h: 60 }); scheduleProp('fragment', 4180, { u: 0, v: 54 });
  for (let i = 0; i < 4; i++) scheduleProp('geyser', 4400 + i * 330, { u: [16, -18, 0, 24][i], phase: i, period: 2.8 });
  scheduleProp('ring', 6100, { kind: 'check', u: 0, v: 24 });
  for (const [s, phase, speed] of [[6900, 0, 1.4], [7080, 1.5, 1.4], [7400, 0.6, 1.7], [7800, 2, 1.8], [7930, 0.4, 1.8], [8700, 0, 2], [9060, 1.2, 2], [9180, 2.6, 2], [9640, 0.5, 2.2]]) scheduleProp('press', s, { phase, speed });
  for (const [s, u, h] of [[7240, -26, 80], [7600, 24, 90], [8160, 0, 50], [8900, 28, 90], [8900, -28, 90], [9440, 0, 60]]) scheduleProp('spire', s, { style: 'forge', u, h });
  scheduleProp('ring', 7240, { u: 12, v: 28 }); scheduleProp('ring', 8160, { u: 0, v: 60 }); scheduleProp('ring', 8900, { u: 0, v: 30 }); scheduleProp('gate', 9900, { u: 0, w: 28 }); scheduleProp('ring', 9440, { kind: 'gold', u: -36, v: 12 }); scheduleProp('ring', 10250, { u: 0, v: 26 });
}
let em = 0;
function embers(dt) {
  em += dt * 26; const c = G.camera.position;
  while (em > 1) { em--; FX.add.spawn(c.x + rand(-70, 70), c.y + rand(-25, 30), c.z - rand(40, 170), rand(-6, 6), rand(4, 14), 10, 1.8, 0.7, 0.2, [5, 1.8, 0.4, 0.9], [1.6, 0.3, 0.05, 0], 0); }
}
export default {
  id: 'scarlet', no: 6, title: 'FORJA ESCARLATE', place: 'PLANETA IGNIA', sub: 'PLANETA IGNIA · A FUNDIÇÃO DO VAZIO', resultSub: 'PLANETA IGNIA · FORJA INIMIGA · DESTRUÍDA',
  music: 'stage6', bossAt: 10750, checkpoints: [0, 6050, 10900], wingRearAt: WING_REAR_AT,
  world: { zoneW, pathX, terrainHeight, faceColor, decorate, palettes: PALETTES, paletteKeys: KEYS },
  script,
  onSetup: clearSeq, onExit: clearSeq, onUpdate(dt) { updateSeq(); if (dt > 0) embers(dt); },
  boss: {
    id: 'orochi', en: 'YAMATA NO OROCHI', title: 'FERA MECÂNICA · YAMATA NO OROCHI', bar: 'FERA MECÂNICA OROCHI', bannerAt: 4.4,
    introLines: [
      { who: 'orochi', text: 'NÓS SOMOS OITO. NÓS SOMOS FOME. NÓS SOMOS… O NOVO CORPO DELE.', hold: 0.9 },
      { who: 'rio', text: 'É o esqueleto do Sargaço! Deram carne de metal derretido para ele!', hold: 0.6 },
      { who: 'hou', text: 'Oito cabeças, um coração. Cortem todas. Esquadrão Lancer, é tudo ou nada!', hold: 0.9 },
    ],
  },
  onBossPhase(p) {
    if (p === 1) kotaOr('São oito pescoços e só quatro de nós! Matemática injusta!', 'gantetsu', 'Uma cabeça de cada vez.', { prio: 1 });
    if (p === 2) radio('rio', 'Todas caíram! O coração está exposto!', { prio: 2 });
    if (p === 3) { radio('orochi', 'CORTEM… CORTEM… SEMPRE HÁ MAIS UMA…', { prio: 2, hold: 1 }); after(3, () => { if (G.state === 'play') { crossView('ibuki', { dist: 260, dur: 2 }); radio('ibuki', '…Lancer 1. O coração… mire no coração. Eu seguro… uma delas!', { prio: 2, hold: 0.8 }); spawnProp('item', G.rail.d + 380, { kind: 'shield', u: 0, v: 26 }); } }); }
    if (p === 4 && !G.run.sb) { G.run.sb = true; radio('gantetsu', 'As cabeças voltaram. Então cortamos de novo.', { prio: 1 }); }
  },
  onBossCharge() {}, onBossPartDown(left) { if (left === 4) radio('rio', 'Metade das cabeças abatida!', { prio: 1 }); },
  onBossDying() { radio('orochi', 'NÓS… ÉRAMOS… OITO…', { prio: 2, hold: 0.8 }); },
  clearTime: 12,
  onClear() {
    after(1.6, () => radio('gantetsu', 'Ibuki. Responda. …Ibuki!', { prio: 2, hold: 0.8 }));
    after(4, () => radio('ibuki', '…Você continua gritando no rádio, Gantetsu.', { prio: 1, hold: 1.2 }));
    after(6.8, () => radio('gantetsu', '…Atrasada cinco anos. Bem-vinda de volta, comandante.', { hold: 1.2 }));
  },
  onFragment() { radio('rio', 'Mais um! As pontas se encaixam… a lança está quase inteira!', { prio: 1 }); },
  absent: () => [], rank: { S: 140, A: 108, B: 75, medal: 124 },
  resultNote: (run) => (run.gotFrag ? 'fragmento da lança <b>obtido</b>' : ''),
  map: { target: 'ignia' },
  briefing: {
    lines: [
      { who: 'rio', text: 'Ignia: superfície coberta de lava, e no centro dela uma fundição do tamanho de uma cidade.' },
      { who: 'hou', text: 'É lá que estão reconstruindo o esqueleto. Se ele despertar, perderemos o sistema inteiro.' },
      { who: 'gantetsu', text: 'Ibuki também está lá. Peço permissão para…' },
      { who: 'hou', text: 'Não precisa pedir. Resgatar a comandante faz parte da missão.' },
      { who: 'kota', text: 'Esquadrão Lancer: destruir a cobra gigante E buscar a chefe. Moleza!' },
    ],
    objective: 'Destrua a forja de Ignia e traga Ibuki de volta',
  },
  talk: [
    { who: 'ibuki', text: 'Cinco anos ouvindo aquela voz. Ele se chama Kuubou. Ele come estrelas… e a próxima é Amatera.' },
    { who: 'rio', text: 'O nosso sol!? Sem ele, todos os planetas do sistema congelam em semanas!' },
    { who: 'ibuki', text: 'As feras eram só distração. Ele já está lá. Já começou.' },
    { who: 'tsumuji', text: 'Os Kamaitachi vão junto. Se o sol apagar, ninguém mais paga ninguém.' },
    { who: 'hou', text: 'Ibuki, a nave de comando é sua por direito…' },
    { who: 'ibuki', text: 'Não. Eu vi esse piloto voar. O Lancer 1 já está em boas mãos.' },
    { who: 'kota', text: 'Então vamos todos juntos! Última missão, pessoal!' },
  ],
};
