// MISSION 04 "SILÊNCIO BRANCO" — planet Glacia: the frozen sea → a glacier valley in a blizzard → a duel with IBUKI,
// the commander who never came back → the sealed ruins → YUKI-ONNA.
import * as THREE from 'three';
import { G, rand, lerp, smoothstep, Simplex2, fbm2, ridged2, emit, after } from '../core.js';
import { scheduleProp, spawnProp } from '../props.js';
import { spawnEnemy, paint } from '../enemies.js';
import { mergeGeometries } from '../world.js';
import { FX } from '../fx.js';
import { AudioSys } from '../audio.js';
import { radio, tip } from '../hud.js';
import { setWingStance, kotaOr } from '../wingmen.js';
import { crossView } from '../flyby.js';
import { D, vWing, snake, fromBehind, holders, ringOf, crossing, divers, turret, mine } from '../level.js';
import { getAce } from '../ace.js';
import { say, updateSeq, clearSeq, WING_REAR_AT, bossApproach, zones, valley, scatter, instances, jitter, lin } from './kit.js';

const zoneW = zones([['sea', 0], ['canyon', 3000], ['plain', 6200], ['ruins', 8800], ['boss', 10500]], 600);
const _w = {}, _pw = {};
const N1 = new Simplex2(4101), N2 = new Simplex2(4202), N3 = new Simplex2(4303);
function pathX(d) {
  const w = zoneW(d, _pw);
  return (w.sea + w.plain * 0.5) * 60 * Math.sin(d * 0.0012 + 1) + w.canyon * (120 * Math.sin((d - 3000) * 0.0019) + 26 * Math.sin(d * 0.0046)) + w.ruins * 40 * Math.sin(d * 0.0016);
}
function terrainHeight(x, z) {
  const d = -z, adx = Math.abs(x - pathX(d)), w = zoneW(d, _w), n = N2.noise(x * 0.02, z * 0.02);
  let h = 0;
  // ice floes: flat plates just above the water, broken by dark leads
  if (w.sea > 0.001) { const f = N1.noise(x * 0.008, z * 0.008); h += w.sea * (f > -0.12 ? 1.4 + n * 0.5 + smoothstep(120, 420, adx) * 60 * Math.max(0, fbm2(N3, x * 0.004, z * 0.004, 3)) : -7); }
  if (w.canyon > 0.001) h += w.canyon * valley(adx + 7 * n, 58 + 9 * Math.sin(d * 0.0034), 26, -2 + n, 96 + 60 * fbm2(N3, x * 0.004, z * 0.004, 3));
  if (w.plain > 0.001) h += w.plain * (0.6 + n + smoothstep(70, 500, adx) * 90 * ridged2(N1, x * 0.0022, z * 0.0022, 3));
  if (w.ruins > 0.001) h += w.ruins * (0.4 + n * 0.5 + smoothstep(80, 86, adx) * 10 + smoothstep(150, 156, adx) * 16 + smoothstep(230, 400, adx) * 60);
  if (w.boss > 0.001) h += w.boss * (0.8 + n * 0.3 + smoothstep(300, 700, adx) * 130 * ridged2(N1, x * 0.002, z * 0.002, 3));
  const far = smoothstep(700, 1500, adx);
  return far > 0 ? h + far * 290 * ridged2(N3, x * 0.0012, z * 0.0012, 4) : h;
}
function faceColor(x, y, z, ny, out) {
  const j = 0.95 + (jitter(x, z) - 1) * 0.5, w = zoneW(-z, _w);
  let c = y < -1 ? lin('#2f6a86') : ny < 0.55 ? lin('#6fb2d6') : ny < 0.78 ? lin('#a4d0e8') : lin('#e9f2f8');
  if (y > 150 && ny < 0.8) c = lin('#5d6b80');
  if (w.ruins > 0.5 && ny < 0.7) c = lin('#56708e');
  return out.setRGB(c.r * j, c.g * j, c.b * j);
}
let G1 = null;
const geos = () => G1 || (G1 = {
  shard: mergeGeometries([paint(new THREE.ConeGeometry(3, 18, 5).translate(0, 8, 0), '#9fd6ee'), paint(new THREE.ConeGeometry(1.9, 11, 5).rotateZ(-0.5).translate(3, 4, 0), '#d6f2ff'), paint(new THREE.ConeGeometry(1.6, 9, 5).rotateZ(0.55).translate(-3, 3, 1), '#7cbede')]),
  pine: mergeGeometries([paint(new THREE.CylinderGeometry(0.5, 0.7, 4, 5).translate(0, 2, 0), '#4a3a30'), ...[0, 1, 2].map(i => paint(new THREE.ConeGeometry(4 - i, 5, 7).translate(0, 5 + i * 3, 0), i ? '#dfeaf2' : '#6f95a0'))]),
  pillar: mergeGeometries([paint(new THREE.CylinderGeometry(3, 3.6, 34, 8).translate(0, 17, 0), '#5f7894'), paint(new THREE.BoxGeometry(9, 3, 9).translate(0, 34, 0), '#7f9ab4'), paint(new THREE.TorusGeometry(3.4, 0.4, 4, 10).rotateX(Math.PI / 2).translate(0, 12, 0), '#7fe9ff', 1), paint(new THREE.TorusGeometry(3.3, 0.4, 4, 10).rotateX(Math.PI / 2).translate(0, 25, 0), '#7fe9ff', 1)]),
});
const WORLD = { pathX, terrainHeight };
function decorate(ci, KIT) {
  const list = [], w = zoneW(ci * KIT.CHUNK + 80, {}), g = geos();
  instances(list, g.shard, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 10 + Math.round(14 * w.canyon + 10 * w.boss), near: 53, far: 460, seed: 1, keep: (h) => h > -1, scale: [0.5, 2.4], tilt: 0.3 }));
  if (w.plain + w.canyon > 0.4) instances(list, g.pine, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 34, near: 56, far: 420, seed: 2, keep: (h) => h > 0 && h < 180, scale: [0.8, 1.9] }));
  if (w.ruins > 0.3) instances(list, g.pillar, KIT.decoMat, scatter(ci, KIT, WORLD, { n: 18, near: 66, far: 260, seed: 3, scale: [0.8, 1.7], tall: [0.5, 1.5], tilt: 0.2, sink: 2 }));
  return list;
}
const BASE = { waterDeep: '#0a2c40', waterScatter: '#2f7286', stars: 0, sunDisc: 9, fogHeight: 0.0012, fogFalloff: 0.012 };
const PALETTES = {
  pale: { ...BASE, zenith: '#5a86b8', mid: '#b4cde0', horizon: '#eef0ea', fog: '#cfdde6', sun: '#fff4dc', cloud: '#ffffff', cloudShadow: '#93a8bc', hemiSky: '#c4d8ec', hemiGround: '#8fa6b8', light: '#fff0d8', sunElev: 14, sunAz: -36, sunLight: 2.3, fogDensity: 0.0008, fogStart: 200, glow: 0.32, cloudCover: 0.55, hemi: 0.95, exposure: 0.8, bloom: 0.36, env: 0.8 },
  blizzard: { ...BASE, zenith: '#6d8296', mid: '#93a7b8', horizon: '#c2ced6', fog: '#a9b9c6', sun: '#e4ecf2', cloud: '#d8e2ea', cloudShadow: '#6d8092', hemiSky: '#b0c2d2', hemiGround: '#7488a0', light: '#dce8f2', sunElev: 24, sunAz: -30, sunLight: 1.6, fogDensity: 0.0019, fogStart: 130, glow: 0.2, cloudCover: 0.95, hemi: 1.05, exposure: 0.82, bloom: 0.36, env: 0.7 },
  aurora: { ...BASE, zenith: '#071630', mid: '#1f5a72', horizon: '#5cc2a0', fog: '#2d5a6e', sun: '#d8fff0', cloud: '#5ac8a8', cloudShadow: '#122a40', hemiSky: '#7ac0c8', hemiGround: '#38506e', light: '#c4f0ec', sunElev: 22, sunAz: -28, sunLight: 1.7, fogDensity: 0.0007, fogStart: 210, glow: 0.4, cloudCover: 0.4, hemi: 1.2, stars: 0.9, exposure: 1.05, bloom: 0.58, env: 0.9 },
};
const KEYS = [{ at: 0, name: 'pale' }, { at: 2400, name: 'pale' }, { at: 3600, name: 'blizzard' }, { at: 5600, name: 'blizzard' }, { at: 6500, name: 'pale' }, { at: 7800, name: 'pale' }, { at: 9000, name: 'aurora' }, { at: 12000, name: 'aurora' }];

// ============================================================ The duel
function duel() {
  const A = getAce(), run = G.run;
  say(['rio', 'Contato único, muito rápido! O sinal de identificação é… Lancer 1!?', { prio: 2 }], ['gantetsu', 'Impossível. Esse jeito de voar… IBUKI!?', { hold: 0.6 }], ['ibuki', '…Lancer. Alvo confirmado. Eliminar.', { hold: 0.6 }],
    ['hou', 'Comandante Ibuki… o que fizeram com você!? Lancer 1, não há escolha. Defenda-se!']);
  A.start((ev) => {
    if (ev === 'roll') { radio('gantetsu', 'Ela repele laser com a rolagem! Atire logo depois, ou use o tiro carregado!', { prio: 1 }); tip('Ibuki gira para repelir o laser: espere a rolagem acabar ou use o tiro carregado', 6); }
    if (ev === 'dash' && !run.saidDash) { run.saidDash = true; radio('rio', 'Ela vai atravessar você! Desvie!', { prio: 2 }); }
    if (ev === 'half') radio('ibuki', '…Esse movimento… eu… conheço…', { prio: 2, hold: 0.8 });
    if (ev === 'down') { run.beatIbuki = true; emit('bonus', 5000, A.pos.clone(), 'DUELO +5000'); say(['ibuki', '…Gan…tetsu…? Fujam… do vazio…', { prio: 2, hold: 1 }], ['gantetsu', 'IBUKI! Espere!'], ['rio', 'Ela saltou para fora do sistema… mas está viva. Comandante Ibuki está viva!']); spawnProp('item', G.rail.d + 420, { kind: 'shield', u: 0, v: 24 }); }
  });
  after(7.5, () => { if (A.active) A.engage(); });
}
const ace = () => getAce();

function script(at) {
  at(120, () => radio('hou', 'Planeta Glacia… Faz cinco anos que ninguém da União pisa aqui.', { hold: 1.8 }));
  at(WING_REAR_AT, () => setWingStance('rear', 0.5));
  at(560, () => { vWing('interceptor', 5, 740, 22); kotaOr('Que silêncio… dá até arrepio.', 'rio', 'Nenhum som além dos nossos motores.'); });
  at(1000, () => snake('drone', 8, 700, 10, 22));
  at(1400, () => { for (let i = 0; i < 4; i++) spawnEnemy('seeker', 'seek', { s: D() + 800 + i * 60, u: (i - 1.5) * 26, v: 22 + (i % 2) * 16, wait: 0.8 + i * 0.7 }); radio('rio', 'Caçadores suicidas! Eles travam e mergulham: atire antes ou desvie no último instante!', { prio: 2 }); });
  at(1950, () => { holders('raptor', 2, 170); });
  at(2350, () => { crossing('interceptor', 6, 230, -1, 26); });
  at(2750, () => { holders('carrier', 1, 150, { carry: 'laser', carryIndex: 0, stay: 8, v: 24 }); fromBehind('dart', 5); });
  at(3150, () => say(['rio', 'Nevasca à frente. Os sensores estão quase cegos.'], ['gantetsu', 'Foi neste vale que nos separamos dela. Ela mandou a gente ir na frente… e ficou.', { hold: 1 }]));
  at(3500, () => { turret(4000, -26); turret(4080, 30); });
  at(3850, () => { divers('dart', 6); });
  at(4250, () => { holders('bulwark', 1, 150, { stay: 10, v: 26, carry: 'bomb', carryIndex: 0 }); snake('dart', 4, 700, -16, 30); });
  at(4750, () => { ringOf('drone', 10, 190, { r: 22, v: 28 }); });
  at(5150, () => { for (let i = 0; i < 5; i++) spawnEnemy('seeker', 'seek', { s: D() + 820 + i * 50, u: (i - 2) * 20, v: 16 + (i % 3) * 14, wait: 0.6 + i * 0.6 }); });
  at(5550, () => { fromBehind('interceptor', 6); for (let i = 0; i < 6; i++) mine(6000 + i * 45, rand(-28, 28), rand(12, 40)); });
  at(5980, () => radio('rio', 'Passamos da nevasca. O céu está abrindo.'));
  at(6320, () => crossView('ibuki', { dist: 240, dur: 2.2 }));
  at(6500, () => { G.run.checkpoint = Math.max(G.run.checkpoint || 0, 6050); duel(); });
  at(8700, () => { const A = ace(); if (A.alive) { A.retreat(); say(['ibuki', '…Sinal de retorno. …Retirada.'], ['gantetsu', 'Ela foi embora… Ela não é nossa inimiga. Não de verdade.']); } });
  at(9000, () => { say(['rio', 'As ruínas! Os selos estão… rachados por dentro.']); vWing('raptor', 3, 700, 30); turret(9500, -60, { type: 'aagun' }); turret(9560, 60, { type: 'aagun' }); });
  at(9400, () => { holders('bulwark', 2, 160, { stay: 9, v: 30 }); });
  at(9800, () => { crossing('interceptor', 6, 230, 1, 26); });
  at(10150, () => { ringOf('interceptor', 6, 190, { r: 22, v: 30 }); holders('carrier', 1, 150, { carry: 'shield', carryIndex: 0, v: 18 }); });
  bossApproach(at, 'rio', 'A temperatura está despencando… tem alguém cantando no meio da neve!?');

  scheduleProp('ring', 1200, { u: 12, v: 20 }); scheduleProp('spire', 1700, { style: 'ice', u: -24, h: 60 }); scheduleProp('spire', 1820, { style: 'ice', u: 20, h: 76 }); scheduleProp('ring', 1820, { u: -14, v: 14 });
  scheduleProp('spire', 2260, { style: 'ice', u: 0, h: 44 }); scheduleProp('ring', 2260, { kind: 'gold', u: 0, v: 53 }); scheduleProp('ring', 2900, { u: 0, v: 26 });
  scheduleProp('lintel', 3400, { style: 'ice', v: 30 }); scheduleProp('ring', 3400, { u: 0, v: 14 });
  for (const [s, u, h] of [[3700, 24, 90], [3780, -20, 80], [4140, 0, 58], [4500, -30, 100], [4500, 30, 100], [4980, 14, 70], [5060, -18, 84], [5460, 0, 50]]) scheduleProp('spire', s, { style: 'ice', u, h });
  scheduleProp('ring', 4500, { u: 0, v: 30 }); scheduleProp('lintel', 5320, { style: 'ice', v: 44 }); scheduleProp('fragment', 5320, { u: 0, v: 56 }); scheduleProp('ring', 5320, { u: 0, v: 24 });
  scheduleProp('ring', 6100, { kind: 'check', u: 0, v: 24 }); scheduleProp('ring', 7300, { u: 20, v: 34 }); scheduleProp('ring', 8200, { u: -20, v: 20 });
  for (const [s, u, h] of [[9180, -26, 70], [9260, 24, 90], [9680, 0, 60], [10040, 28, 80], [10040, -28, 80]]) scheduleProp('spire', s, { style: 'ice', u, h });
  scheduleProp('lintel', 9420, { style: 'ice', v: 18 }); scheduleProp('gate', 9900, { u: 0, w: 28 }); scheduleProp('ring', 9680, { kind: 'gold', u: 36, v: 10 }); scheduleProp('ring', 10280, { u: 0, v: 26 });
}
let snowT = 0;
function snow(dt) {   // flakes streaming past the camera
  const w = zoneW(G.rail.d, _w), n = 0.35 + 0.65 * w.canyon + 0.3 * w.boss;
  snowT += dt * 60 * n;
  const c = G.camera.position;
  while (snowT > 1) { snowT--; FX.smoke.spawn(c.x + rand(-60, 60), c.y + rand(-10, 45), c.z - rand(40, 150), rand(-14, -4), rand(-12, -5), 20, 1.4, 0.45, 0.45, [0.95, 0.97, 1, 0.8], [0.95, 0.97, 1, 0], 0); }
}

export default {
  id: 'white', no: 4, title: 'SILÊNCIO BRANCO', place: 'PLANETA GLACIA', sub: 'PLANETA GLACIA · VALE DO ÚLTIMO ADEUS', resultSub: 'PLANETA GLACIA · RUÍNAS SELADAS · ALCANÇADAS',
  music: 'stage4', bossAt: 10750, checkpoints: [0, 6050, 10900], wingRearAt: WING_REAR_AT,
  world: { zoneW, pathX, terrainHeight, faceColor, decorate, palettes: PALETTES, paletteKeys: KEYS },
  script,
  onSetup() { clearSeq(); getAce().stop(); }, onExit() { clearSeq(); getAce().stop(); },
  onUpdate(dt) { updateSeq(); getAce().update(dt); if (dt > 0) snow(dt); },
  warm: () => { const a = getAce(); a.root.visible = true; return [a.root]; },
  boss: {
    id: 'yukionna', en: 'YUKI-ONNA', title: 'FERA MECÂNICA · YUKI-ONNA', bar: 'FERA MECÂNICA YUKI-ONNA', bannerAt: 4.2,
    introLines: [
      { who: 'yukionna', text: '…Shhh… O silêncio é tão bonito. Fiquem aqui… para sempre.', hold: 0.8 },
      { who: 'kota', text: 'F-fantasma! É um fantasma! Eu quero ir pra casa!', hold: 0.6 },
      { who: 'rio', text: 'É a guardiã do selo, tomada pelo vazio. Destrua os seis cristais em volta dela!', hold: 0.8 },
    ],
  },
  onBossPhase(p) {
    if (p === 1) radio('rio', 'Os cristais são o escudo. Um por um, sem parar de se mexer!', { prio: 1 });
    if (p === 2) radio('gantetsu', 'O gelo do peito se partiu. Agora!', { prio: 2 });
    if (p === 3) radio('yukionna', '…Que barulho… vocês fazem… BARULHO DEMAIS!', { prio: 2, hold: 1 });
    if (p === 4 && !G.run.sb) { G.run.sb = true; radio('rio', 'Novos cristais se formando… de novo, comandante!', { prio: 1 }); }
  },
  onBossCharge() {}, onBossPartDown(left) { if (left === 3) radio('rio', 'Faltam três cristais!', { prio: 1 }); },
  onBossDying() { radio('yukionna', '…Ah… a neve… parou…', { prio: 2, hold: 0.8 }); },
  onClear() {
    after(1.6, () => radio('rio', 'O sinal da nave de Ibuki foi registrado! Dá para rastrear o salto!', { prio: 2 }));
    after(4, () => radio('gantetsu', 'Ela falou o meu nome. Ela ainda está lá dentro.', { prio: 1, hold: 1.2 }));
    after(6.6, () => radio('hou', '…Então vamos trazê-la de volta.', { hold: 1.2 }));
  },
  onFragment() { radio('gantetsu', 'Este fragmento… Ibuki procurava por isto, cinco anos atrás.', { prio: 1 }); },
  absent: () => [], rank: { S: 130, A: 100, B: 70, medal: 116 },
  resultNote: (run) => `Duelo com Ibuki <b>${run.beatIbuki ? 'VENCIDO' : 'interrompido'}</b>` + (run.gotFrag ? '　fragmento da lança <b>obtido</b>' : ''),
  map: { target: 'glacia' },
  botTargets: () => { const a = getAce(); return a.alive && a.engaged ? [a.target] : []; },
  briefing: {
    lines: [
      { who: 'hou', text: 'Próximo destino: Glacia. Cinco anos atrás, a comandante Ibuki ficou para trás nas ruínas deste planeta.' },
      { who: 'gantetsu', text: 'Eu era o ala dela. Ela disse “vão na frente, já alcanço vocês”. …Nunca alcançou.' },
      { who: 'rio', text: 'Segundo a inscrição de Aridia, as ruínas de Glacia são um selo. O que está preso lá talvez já não esteja mais.' },
      { who: 'kota', text: 'Gantetsu… se ela estiver por aí, a gente acha. Palavra de Lancer!' },
      { who: 'hou', text: 'Verifiquem o selo. E tomem cuidado com a nevasca.' },
    ],
    objective: 'Atravesse o vale de Glacia e verifique o selo das ruínas',
  },
  talk: [
    { who: 'rio', text: 'O selo se rompeu há exatamente cinco anos. Ibuki não foi vítima de um acidente… ela segurou a porta sozinha.' },
    { who: 'gantetsu', text: 'E o que saiu de lá a levou. Como piloto. Como arma.' },
    { who: 'kota', text: 'Que covardia… usar ela contra a gente!' },
    { who: 'rio', text: 'Rastreei o salto. O destino é… planeta Silva.' },
    { who: 'kota', text: 'Silva!? Mas… mas é a minha casa! Minha família mora lá!' },
    { who: 'hou', text: 'Todas as unidades, partida imediata. Vamos chegar a tempo, Kota.' },
  ],
};
