// MISSION 03 "DUNAS ÂMBAR" — planet Aridia: open dunes with leaping sand worms → a gorge of buried colossi → the ruin
// city the machines are digging up → the great spider TSUCHIGUMO.
import * as THREE from 'three';
import { G, rand, lerp, smoothstep, Simplex2, fbm2, ridged2, after } from '../core.js';
import { scheduleProp } from '../props.js';
import { spawnEnemy, paint } from '../enemies.js';
import { mergeGeometries } from '../world.js';
import { radio, tip } from '../hud.js';
import { setWingStance, kotaOr } from '../wingmen.js';
import { D, vWing, snake, fromBehind, holders, ringOf, crossing, divers, turret, mine } from '../level.js';
import { say, updateSeq, clearSeq, WING_REAR_AT, bossApproach, zones, valley, scatter, instances, jitter, lin } from './kit.js';

const zoneW = zones([['dunes', 0], ['gorge', 4200], ['city', 7700], ['boss', 10400]], 600);
const _w = {}, _pw = {};
const N1 = new Simplex2(311), N2 = new Simplex2(622), N3 = new Simplex2(933);
function pathX(d) {
  const w = zoneW(d, _pw);
  return (w.dunes + w.boss * 0.4) * (60 * Math.sin(d * 0.001 + 0.3) + 20 * Math.sin(d * 0.0026)) + w.gorge * (110 * Math.sin((d - 4200) * 0.0018) + 30 * Math.sin(d * 0.004)) + w.city * 34 * Math.sin(d * 0.0014);
}
function terrainHeight(x, z) {
  const d = -z, adx = Math.abs(x - pathX(d)), w = zoneW(d, _w);
  const ripple = 1.6 * Math.sin(x * 0.05 + N2.noise(x * 0.004, z * 0.004) * 6) + 1.2 * N2.noise(x * 0.03, z * 0.03);
  const crest = 1 - Math.abs(N1.noise(x * 0.0034 + z * 0.0012, z * 0.0022));   // sharp-backed dunes
  const dune = -2 + ripple + crest * crest * lerp(5, 62, smoothstep(55, 240, adx));
  let h = (w.dunes + w.boss) * dune;
  if (w.gorge > 0.001) {
    let g = valley(adx + 6 * N2.noise(x * 0.02, z * 0.02), 60 + 12 * Math.sin(d * 0.003), 40, -3 + ripple, 104 + 40 * fbm2(N3, x * 0.003, z * 0.003, 3));
    const st = 11, t = g / st, f = Math.floor(t); if (adx > 62) g = lerp(g, (f + smoothstep(0.5, 0.95, t - f)) * st, 0.75);
    h += w.gorge * g;
  }
  if (w.city > 0.001) h += w.city * (-2 + ripple * 0.4 + smoothstep(74, 80, adx) * 7 + smoothstep(130, 136, adx) * 9 + smoothstep(200, 420, adx) * 40 * crest);
  const far = smoothstep(700, 1500, adx);
  return far > 0 ? h + far * 240 * ridged2(N3, x * 0.0011, z * 0.0011, 4) : h;
}
function faceColor(x, y, z, ny, out) {
  const w = zoneW(-z, _w), j = jitter(x, z);
  let c = ny < 0.72 ? lin('#a9602f') : y > 60 ? lin('#c98a4c') : y > 14 ? lin('#e3ae62') : lin('#eec27c');
  if (w.gorge > 0.5 && ny < 0.8) c = [lin('#9a4f2a'), lin('#c47a42'), lin('#dba063'), lin('#84412a')][Math.abs(Math.floor(y / 11)) % 4];
  if (w.city > 0.5 && y > 3 && y < 30 && ny > 0.9) c = lin('#b8925e');
  return out.setRGB(c.r * j, c.g * j, c.b * j);
}
let G1 = null;
function geos() {
  return G1 || (G1 = {
    cactus: mergeGeometries([paint(new THREE.CylinderGeometry(1, 1.2, 9, 7).translate(0, 4.5, 0), '#5d7a3c'), paint(new THREE.CylinderGeometry(0.7, 0.7, 4, 6).translate(2.4, 6, 0), '#6b8a44'), paint(new THREE.CylinderGeometry(0.6, 0.6, 2.4, 6).rotateZ(1.5).translate(1.4, 4.2, 0), '#5d7a3c')]),
    ruin: mergeGeometries([paint(new THREE.BoxGeometry(12, 26, 12).translate(0, 13, 0), '#b28a58'), paint(new THREE.BoxGeometry(15, 3, 15).translate(0, 26, 0), '#94703f'), paint(new THREE.BoxGeometry(9, 14, 9).translate(0, 33, 0), '#a67d4c'), paint(new THREE.BoxGeometry(3, 1, 12.4).translate(0, 18, 0), '#46e0ff', 0.9), paint(new THREE.BoxGeometry(12.4, 1, 3).translate(0, 18, 0), '#46e0ff', 0.9)]),
    rib: mergeGeometries([paint(new THREE.TorusGeometry(26, 2.4, 6, 14, 2.4).rotateZ(0.4), '#e8d8b0')]),
    crane: mergeGeometries([paint(new THREE.BoxGeometry(3, 46, 3).translate(0, 23, 0), '#3b3f4a'), paint(new THREE.BoxGeometry(34, 2.4, 2.4).translate(9, 45, 0), '#c9a03a'), paint(new THREE.BoxGeometry(0.5, 20, 0.5).translate(22, 35, 0), '#2a2d36'), paint(new THREE.OctahedronGeometry(2.4, 0).translate(22, 24, 0), '#ff5a2a', 1)]),
  });
}
const WORLD = { pathX, terrainHeight };
function decorate(ci, KIT) {
  const list = [], w = zoneW(ci * KIT.CHUNK + 80, {}), g = geos();
  instances(list, KIT.rockGeo, KIT.decoMat, scatter(ci, KIT, WORLD, { n: w.gorge > 0.5 ? 26 : 12, near: 52, far: 520, seed: 1, scale: [0.6, 2.6], tilt: 0.8 }));
  if (w.dunes > 0.4 || w.gorge > 0.4) instances(list, g.cactus, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 16, near: 54, far: 420, seed: 2, keep: (h) => h < 40, scale: [0.7, 1.6] }));
  if (w.dunes > 0.4 && ci % 4 === 0) instances(list, g.rib, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 3, near: 110, far: 300, seed: 3, sink: 8, scale: [0.8, 1.6], tilt: 0.4 }));
  if (w.city > 0.3) {
    instances(list, g.ruin, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 18, near: 72, far: 330, seed: 4, sink: 4, scale: [0.6, 1.7], tall: [0.5, 1.6], tilt: 0.16 }));
    instances(list, g.crane, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 3, near: 80, far: 190, seed: 5, scale: [0.8, 1.5] }));
  }
  return list;
}

const BASE = { waterDeep: '#3a2a1a', waterScatter: '#6a4a2a', sunDisc: 11, fogHeight: 0.0013, fogFalloff: 0.011, stars: 0, cloudCover: 0.14 };
const PALETTES = {
  noon: { ...BASE, zenith: '#3a78b8', mid: '#b4cfd8', horizon: '#f6d9a0', fog: '#ecc78e', sun: '#fff0c8', cloud: '#fff6e4', cloudShadow: '#c0a080', hemiSky: '#c4d4e4', hemiGround: '#a87440', light: '#ffe8b8', sunElev: 34, sunAz: -46, sunLight: 3.1, fogDensity: 0.0006, fogStart: 240, glow: 0.28, hemi: 0.95, exposure: 0.88, bloom: 0.38, env: 0.8 },
  storm: { ...BASE, zenith: '#8a5a34', mid: '#c48a50', horizon: '#eaa85a', fog: '#d0904e', sun: '#ffd890', cloud: '#f0c088', cloudShadow: '#7a4a2c', hemiSky: '#d8a878', hemiGround: '#7a4a28', light: '#ffc888', sunElev: 20, sunAz: -40, sunLight: 2.5, fogDensity: 0.0012, fogStart: 160, glow: 0.42, cloudCover: 0.5, hemi: 1.05, exposure: 0.92, bloom: 0.45, env: 0.8 },
  gold: { ...BASE, zenith: '#2c4a86', mid: '#c69a92', horizon: '#ffb062', fog: '#e09a62', sun: '#ffce86', cloud: '#ffdcb8', cloudShadow: '#8a5a5a', hemiSky: '#a8a4c8', hemiGround: '#7a4c30', light: '#ffc27a', sunElev: 9, sunAz: -34, sunLight: 2.8, fogDensity: 0.0007, fogStart: 220, glow: 0.42, cloudCover: 0.26, hemi: 1, exposure: 0.95, bloom: 0.48, env: 0.82 },
};
const KEYS = [{ at: 0, name: 'noon' }, { at: 3000, name: 'noon' }, { at: 4100, name: 'storm' }, { at: 6600, name: 'storm' }, { at: 7900, name: 'gold' }, { at: 11000, name: 'gold' }];

const crawlers = (...list) => { for (const [ds, u] of list) spawnEnemy('crawler', 'walk', { s: D() + ds, u, au: 9, ph: u, speed: 8 }); };
function script(at) {
  at(120, () => radio('hou', 'Planeta Aridia. As máquinas estão escavando ruínas mais antigas que a própria União.', { hold: 1.8 }));
  at(480, () => kotaOr('Só tem areia pra todo lado! Vai entrar até na cabine!', 'rio', 'Visibilidade boa por enquanto. Aproveitem.'));
  at(WING_REAR_AT, () => setWingStance('rear', 0.5));
  at(620, () => vWing('interceptor', 5, 720, 26));
  at(1050, () => snake('dart', 7, 700, -14, 20));
  at(1450, () => { radio('rio', 'Vibração na areia… tem alguma coisa enorme lá embaixo! Ela vai saltar!', { prio: 2 }); });
  at(1950, () => { crawlers([720, -30], [790, 26]); radio('gantetsu', 'Lançadores rastejantes no solo. Os mísseis podem ser abatidos.', { prio: 1 }); });
  at(2350, () => crossing('drone', 8, 230, 1, 26));
  at(2650, () => { holders('bulwark', 1, 150, { stay: 11, v: 24, carry: 'bomb', carryIndex: 0 }); radio('gantetsu', 'Um Baluarte! Laser comum não atravessa aquele escudo. Use o tiro carregado!', { prio: 2 }); tip('Baluarte: segure o TIRO e solte carregado, ou use a BOMBA', 6, 'Baluarte: segure FOGO e solte carregado, ou use BOMBA'); });
  at(3150, () => { fromBehind('dart', 6); });
  at(3550, () => { vWing('raptor', 3, 700, 30); crawlers([700, 0]); });
  at(3950, () => holders('carrier', 1, 150, { carry: 'laser', carryIndex: 0, stay: 8, v: 28 }));
  // ===== gorge
  at(4300, () => say(['rio', 'Entrando no desfiladeiro. A tempestade de areia vai derrubar a visibilidade!'], ['gantetsu', 'Essas colunas… foram esculpidas. É a entrada das ruínas.']));
  at(4550, () => { turret(5060, -30); turret(5140, 28); });
  at(4850, () => divers('interceptor', 4));
  at(5250, () => ringOf('drone', 10, 190, { r: 20, v: 28 }));
  at(5650, () => { crawlers([620, -22], [690, 22], [760, 0]); });
  at(6000, () => { fromBehind('interceptor', 5); });
  at(6500, () => { holders('bulwark', 2, 155, { stay: 10, v: 28 }); });
  at(6900, () => { snake('dart', 8, 680, 0, 26, { au: 30 }); });
  at(7300, () => { for (let i = 0; i < 8; i++) mine(7640 + i * 42, rand(-32, 32), rand(10, 44)); });
  // ===== city
  at(7750, () => say(['rio', 'Olhem aquilo… uma cidade inteira debaixo da areia!'], ['hou', 'As inscrições falam de uma “lança que feriu a noite”. É isso que eles procuram.', { hold: 1 }], ['kota', 'Lança? Tipo… os fragmentos que a gente vem achando!?']));
  at(8050, () => { turret(8520, -58, { type: 'aagun' }); turret(8600, 58, { type: 'aagun' }); vWing('dart', 7, 700, 30, { speed: 34 }); });
  at(8500, () => { spawnEnemy('gunship', 'flyby', { s: D() + 900, dist: 250, enter: 4, close: 3, u0: -80, su: 8, v: 42, life: 20 }, { carry: 'bomb' }); radio('gantetsu', 'Canhoneira transportando artefatos! Derrube-a!', { prio: 1 }); });
  at(9050, () => { crawlers([640, -34], [700, 34]); crossing('interceptor', 5, 230, -1, 30); });
  at(9500, () => { fromBehind('raptor', 3); });
  at(9900, () => { ringOf('interceptor', 6, 190, { r: 22, v: 30 }); holders('carrier', 1, 160, { carry: 'shield', carryIndex: 0, v: 16 }); });
  at(10250, () => radio('rio', 'A escavação acaba aqui… o poço é fundo demais. O que eles desenterraram?'));
  bossApproach(at, 'rio', 'O chão está se abrindo! Oito… não, isso são pernas!?');

  scheduleProp('ring', 1150, { u: -10, v: 24 });
  scheduleProp('worm', 1900, { dir: 1 }); scheduleProp('worm', 2560, { dir: -1, h: 50 }); scheduleProp('worm', 3420, { dir: 1, h: 72 }); scheduleProp('worm', 3520, { dir: -1, h: 54, from: 420 });
  scheduleProp('ring', 2100, { u: 20, v: 16 }); scheduleProp('ring', 3000, { kind: 'gold', u: -38, v: 50 }); scheduleProp('ring', 3800, { u: 0, v: 30 });
  scheduleProp('arch', 4480, { u: 0 }); scheduleProp('ring', 4480, { u: 0, v: 14 });
  scheduleProp('spire', 4900, { u: -22, h: 70 }); scheduleProp('spire', 5020, { u: 24, h: 90 }); scheduleProp('lintel', 5400, { v: 34 }); scheduleProp('ring', 5400, { u: 0, v: 17 });
  scheduleProp('spire', 5760, { u: 0, h: 60 }); scheduleProp('ring', 6100, { kind: 'check', u: 0, v: 24 });
  scheduleProp('lintel', 6420, { v: 16 }); scheduleProp('worm', 6760, { dir: 1, h: 48 });
  scheduleProp('fragment', 5400, { u: 26, v: 54 });
  scheduleProp('spire', 7100, { u: 28, h: 100 }); scheduleProp('spire', 7180, { u: -28, h: 100 }); scheduleProp('ring', 7140, { u: 0, v: 40 });
  for (const [s, u, h] of [[8300, -26, 80], [8420, 22, 60], [8900, 0, 46], [9250, 30, 96], [9330, -30, 90], [9760, -14, 70]]) scheduleProp('spire', s, { u, h });
  scheduleProp('lintel', 8700, { v: 38 }); scheduleProp('gate', 9560, { u: 0, w: 30 }); scheduleProp('lintel', 9980, { v: 18 });
  scheduleProp('ring', 8700, { u: 10, v: 20 }); scheduleProp('ring', 9150, { kind: 'gold', u: 40, v: 12 }); scheduleProp('ring', 10200, { u: 0, v: 26 });
}

export default {
  id: 'amber', no: 3, title: 'DUNAS ÂMBAR', place: 'PLANETA ARIDIA', sub: 'PLANETA ARIDIA · RUÍNAS DA LANÇA', resultSub: 'PLANETA ARIDIA · ESCAVAÇÃO INIMIGA · NEUTRALIZADA',
  music: 'stage3', bossAt: 10750, checkpoints: [0, 6050, 10900], wingRearAt: WING_REAR_AT,
  world: { zoneW, pathX, terrainHeight, faceColor, decorate, palettes: PALETTES, paletteKeys: KEYS, water: false },
  script,
  onSetup: clearSeq, onExit: clearSeq, onUpdate: updateSeq,
  boss: {
    id: 'tsuchigumo', en: 'TSUCHIGUMO', title: 'FERA MECÂNICA · TSUCHIGUMO', bar: 'FERA MECÂNICA TSUCHIGUMO', bannerAt: 4.2,
    introLines: [
      { who: 'tsuchigumo', text: '…Quem pisa na teia… não sai da teia…', hold: 0.8 },
      { who: 'kota', text: 'Uma ARANHA!? Por que tinha que ser uma aranha!?', hold: 0.6 },
      { who: 'gantetsu', text: 'Tsuchigumo, a aranha da terra. Quebre os joelhos brilhantes das patas da frente.', hold: 0.8 },
    ],
  },
  onBossPhase(p) {
    if (p === 1) radio('rio', 'Quatro articulações expostas! Derrube todas para abrir a carapaça!', { prio: 1 });
    if (p === 2) radio('rio', 'A carapaça abriu! Fogo no núcleo!', { prio: 2 });
    if (p === 3) { radio('tsuchigumo', '…Mais fio… mais fio… enrolar tudo…', { prio: 2, hold: 1 }); kotaOr('Ela ficou MAIS brava!?', 'rio', 'Padrão de ataque alterado!'); }
    if (p === 4 && !G.run.sb) { G.run.sb = true; radio('gantetsu', 'As patas se regeneram. Repita quantas vezes for preciso.', { prio: 1 }); }
  },
  onBossCharge() { if (!G.run.sc) { G.run.sc = true; radio('gantetsu', 'Ela vai saltar! Saia da frente!', { prio: 2, hold: 1 }); } },
  onBossDying() { radio('tsuchigumo', '…O fio… arrebentou…', { prio: 2, hold: 0.8 }); },
  onBossPartDown(left) { if (left === 2) radio('rio', 'Metade das patas já era!', { prio: 1 }); },
  onClear() {
    after(1.5, () => kotaOr('Inseto: zero! Lancer: um!', 'rio', 'Alvo destruído. Bom trabalho, comandante.', { prio: 2 }));
    after(3.6, () => radio('rio', 'Consegui ler a inscrição do poço. Ela aponta para… Glacia.', { prio: 1, hold: 1.2 }));
    after(6, () => radio('gantetsu', '…Glacia.', { hold: 1.4 }));
  },
  onFragment() { radio('rio', 'Outro fragmento! Este tem inscrições iguais às das ruínas… é uma ponta de lança.', { prio: 1 }); },
  absent: () => [], rank: { S: 125, A: 95, B: 65, medal: 112 },
  resultNote: (run) => (run.gotFrag ? 'fragmento da lança <b>obtido</b>' : ''),
  map: { target: 'aridia' },
  briefing: {
    lines: [
      { who: 'rio', text: 'As feras mecânicas estão escavando ruínas no planeta desértico Aridia.' },
      { who: 'hou', text: 'Não é mineração. Eles procuram algo específico, e com pressa.' },
      { who: 'gantetsu', text: 'O deserto de lá tem vermes de areia do tamanho de um cruzador. Se a areia tremer, mude de altura.' },
      { who: 'rio', text: 'Também detectei um modelo novo: o “Baluarte”. Aquele escudo só cede a tiros carregados e bombas.' },
      { who: 'hou', text: 'Descubram o que estão desenterrando e impeçam. Esquadrão Lancer, decolar!' },
    ],
    objective: 'Atravesse o deserto de Aridia e impeça a escavação das ruínas',
  },
  talk: [
    { who: 'rio', text: 'Traduzi a parede. “A lança foi quebrada em seis, para que a noite não a encontrasse.”' },
    { who: 'kota', text: 'Então os fragmentos brilhantes são pedaços dela! O que acontece se a gente juntar todos?' },
    { who: 'rio', text: 'Aqui diz que ela feriu “aquele que come estrelas”. O nome dele está riscado, menos dois sinais: vazio e céu. “Kuubou”.' },
    { who: 'hou', text: 'Se as feras mecânicas obedecem a algo assim… explica o tal “patrão”.' },
    { who: 'gantetsu', text: 'As ruínas gêmeas ficam em Glacia. Onde perdemos Ibuki, cinco anos atrás.' },
    { who: 'hou', text: '…Eu sei. Vamos para Glacia.' },
  ],
};
