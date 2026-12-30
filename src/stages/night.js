// MISSION 07 "NOITE LONGA" — the star Amatera: a debris field lit by a dying sun → the fleet of the void → the echo of
// every enemy so far → KUUBOU, the one who eats stars. The endings live in src/story.js.
import * as THREE from 'three';
import { G, rand, lerp, smoothstep, after } from '../core.js';
import { scheduleProp, spawnProp } from '../props.js';
import { spawnEnemy } from '../enemies.js';
import { railToWorld } from '../world.js';
import { glow, beam } from '../fx.js';
import { radio } from '../hud.js';
import { setWingStance } from '../wingmen.js';
import { crossView } from '../flyby.js';
import { spaceDecor } from '../space.js';
import { D, vWing, snake, fromBehind, holders, ringOf, crossing, divers, turret, mine } from '../level.js';
import { say, updateSeq, clearSeq, WING_REAR_AT, bossApproach, zones } from './kit.js';
import { spearWhole } from '../story.js';

const zoneW = zones([['field', 0], ['fleet', 3400], ['dark', 7000], ['boss', 10300]], 700);
const pathX = (d) => (1 - smoothstep(9500, 11000, d)) * (46 * Math.sin(d * 0.0009 + 1) + 14 * Math.sin(d * 0.0023));
function decorate(ci, KIT) {
  const w = zoneW(ci * KIT.CHUNK + 80, {});
  return spaceDecor(ci, KIT.CHUNK, { rocks: Math.round(18 * w.field + 6 * w.fleet + 12 * w.dark + 5 * w.boss), junk: Math.round(3 * w.field + 18 * w.fleet + 12 * w.dark + 6 * w.boss), huge: 0.35 * (1 - w.boss), seed: 7007 });
}
const BASE = { waterDeep: '#000000', waterScatter: '#000000', fogHeight: 0, fogFalloff: 0, sunElev: 20, sunAz: 34 };
const PALETTES = {
  sun: { ...BASE, zenith: '#140a14', mid: '#7a3a1e', horizon: '#f0a03c', fog: '#4a2616', sun: '#fff0c0', cloud: '#ffd890', cloudShadow: '#1c0e0a', hemiSky: '#e0b080', hemiGround: '#4a2c1c', light: '#fff0c8', sunLight: 3.1, sunDisc: 26, fogDensity: 0.0003, fogStart: 280, glow: 0.62, cloudCover: 1, hemi: 1.35, stars: 0.6, exposure: 0.96, bloom: 0.55, env: 0.9 },
  fading: { ...BASE, zenith: '#0a0610', mid: '#54203a', horizon: '#c8583a', fog: '#2c1424', sun: '#ffc070', cloud: '#e08a70', cloudShadow: '#10080e', hemiSky: '#b08098', hemiGround: '#301a24', light: '#ffd0a0', sunLight: 2.4, sunDisc: 20, fogDensity: 0.00034, fogStart: 250, glow: 0.5, cloudCover: 1, hemi: 1.4, stars: 0.9, exposure: 1.02, bloom: 0.58, env: 0.85 },
  eclipse: { ...BASE, zenith: '#030208', mid: '#2c1030', horizon: '#8a2438', fog: '#140a16', sun: '#ff7a4a', cloud: '#b04a5a', cloudShadow: '#06030a', hemiSky: '#a070a0', hemiGround: '#28141e', light: '#ffc0a8', sunLight: 2.1, sunDisc: 14, fogDensity: 0.00034, fogStart: 250, glow: 0.42, cloudCover: 0.95, hemi: 1.55, stars: 1, exposure: 1.1, bloom: 0.62, env: 0.85 },
};
const KEYS = [{ at: 0, name: 'sun' }, { at: 2800, name: 'sun' }, { at: 4400, name: 'fading' }, { at: 7000, name: 'fading' }, { at: 8600, name: 'eclipse' }];

function script(at) {
  at(100, () => say(['hou', 'Estrela Amatera. O brilho caiu trinta por cento em uma hora.', { hold: 1 }], ['ibuki', 'Lancer 1, sigo do seu lado. Desta vez, do lado certo.', { hold: 0.8 }]));
  at(300, () => crossView('ibuki', { dist: 200, dur: 2.4 }));
  at(WING_REAR_AT, () => setWingStance('rear', 0.5));
  at(700, () => vWing('interceptor', 7, 740, 28));
  at(1150, () => { snake('wasp', 9, 700, 0, 28, { au: 32 }); });
  at(1600, () => { holders('bulwark', 2, 155, { stay: 9, v: 30, carry: 'laser', carryIndex: 1 }); });
  at(2050, () => { for (let i = 0; i < 6; i++) spawnEnemy('seeker', 'seek', { s: D() + 780 + i * 40, u: (i - 2.5) * 18, v: 16 + (i % 3) * 14, wait: 0.6 + i * 0.5 }); });
  at(2550, () => { fromBehind('raptor', 4); });
  at(3000, () => { ringOf('interceptor', 8, 190, { r: 24, v: 30 }); });
  at(3500, () => say(['rio', 'Frota do vazio à frente. É… são centenas!'], ['tsumuji', 'Centenas? Então dá umas cinquenta pra cada. Kamaitachi, ao trabalho!', { hold: 0.8 }]));
  at(3700, () => { spawnEnemy('gunship', 'flyby', { s: D() + 900, dist: 250, enter: 4, close: 3, u0: 80, su: -8, v: 40, life: 18 }, { carry: 'bomb' }); });
  at(4100, () => { crossing('wasp', 8, 230, 1, 34); crossing('interceptor', 5, 250, -1, 20); });
  at(4600, () => { vWing('raptor', 5, 700, 30); });
  at(5000, () => { spawnEnemy('gunship', 'flyby', { s: D() + 900, dist: 260, enter: 4, close: 3, u0: -80, su: 8, v: 24, life: 18 }, { carry: 'shield' }); fromBehind('interceptor', 6); });
  at(5600, () => { holders('bulwark', 3, 150, { stay: 9, v: 28 }); });
  at(5950, () => { for (let i = 0; i < 9; i++) mine(6400 + i * 42, rand(-34, 34), rand(8, 48)); });
  at(6500, () => { divers('wasp', 9); });
  at(7050, () => say(['kuubou', '…Que luz pequena vocês são…', { hold: 1 }], ['kota', 'E-essa voz… tá dentro da minha cabeça!?'], ['ibuki', 'Não responda! Foi assim que ele me pegou. Concentrem-se na voz uns dos outros!', { hold: 1 }]));
  at(7350, () => { snake('interceptor', 8, 700, 0, 30, { au: 34 }); });
  at(7800, () => { ringOf('wasp', 12, 190, { r: 26, v: 30 }); });
  at(8250, () => { fromBehind('raptor', 5); for (let i = 0; i < 4; i++) spawnEnemy('seeker', 'seek', { s: D() + 820, u: (i - 1.5) * 24, v: 30, wait: 0.8 + i * 0.5 }); });
  at(8700, () => { say(['kuubou', '…Azul. Violeta. Âmbar. Branco. Verde. Vermelho. Tudo termina em preto…', { hold: 1 }], ['kota', 'Fala isso pra minha avó! Ela não ia gostar nada!'], ['gantetsu', 'Kota tem razão. Avançar!']); holders('bulwark', 2, 160, { stay: 8, v: 30 }); });
  at(9200, () => { crossing('raptor', 4, 230, 1, 30); crossing('wasp', 8, 250, -1, 22); });
  at(9700, () => { vWing('interceptor', 7, 700, 30, { speed: 36 }); holders('carrier', 2, 150, { carry: 'shield', carryIndex: 0, v: 22 }); });
  at(10100, () => { holders('carrier', 2, 150, { carry: 'bomb', carryIndex: 0, v: 26 }); });
  bossApproach(at, 'ibuki', 'Ele está bem ali. Aquilo não é uma mancha no sol… é ELE.');

  scheduleProp('ring', 1100, { u: 0, v: 26 });
  for (const [s, u, v, r, seed] of [[1350, -24, 30, 13, 1], [1480, 22, 18, 11, 2], [1850, 0, 42, 14, 3], [2250, 28, 34, 15, 4], [2350, -26, 16, 12, 5], [2800, 4, 20, 13, 6], [3150, -20, 40, 14, 7]]) scheduleProp('rock', s, { u, v, r, seed });
  scheduleProp('ring', 1850, { u: 0, v: 16 }); scheduleProp('ring', 2700, { kind: 'gold', u: 38, v: 50 }); scheduleProp('ring', 3300, { u: 0, v: 26 });
  scheduleProp('hulk', 4400, { u: -34, v: 30, r: 13, len: 90, seed: 21 }); scheduleProp('hulk', 4900, { u: 32, v: 22, r: 14, len: 100, seed: 22 }); scheduleProp('hulk', 5400, { u: -30, v: 44, r: 12, len: 90, seed: 23 });
  scheduleProp('ring', 4450, { u: 14, v: 26 }); scheduleProp('ring', 5450, { u: 16, v: 20 });
  scheduleProp('ring', 6100, { kind: 'check', u: 0, v: 24 });
  for (let i = 0; i < 12; i++) scheduleProp('geyser', 7300 + i * 230, { style: 'bolt', u: [0, 24, -22, 10, -30, 30, -8, 16, -18, 28, 0, -26][i], phase: i * 0.6, period: 2.3 });
  for (const [s, u, v, r, seed] of [[7600, 20, 40, 14, 11], [8000, -24, 22, 15, 12], [8450, 0, 14, 13, 13], [9000, 26, 30, 15, 14], [9450, -22, 42, 14, 15]]) scheduleProp('rock', s, { u, v, r, seed });
  scheduleProp('ring', 7200, { u: -10, v: 26 }); scheduleProp('ring', 8100, { u: 12, v: 34 }); scheduleProp('ring', 9100, { kind: 'gold', u: -38, v: 10 }); scheduleProp('ring', 9900, { u: 0, v: 26 }); scheduleProp('ring', 10350, { u: 0, v: 26 });
}
export default {
  id: 'night', no: 7, title: 'NOITE LONGA', place: 'ESTRELA AMATERA', sub: 'ESTRELA AMATERA · O FIM DA LUZ', resultSub: 'ESTRELA AMATERA · O AMANHECER VOLTOU',
  music: 'stage7', bossMusic: 'boss2', bossAt: 10750, checkpoints: [0, 6050, 10900], wingRearAt: WING_REAR_AT,
  world: { space: { band: [0.2, 1, 0.3] }, zoneW, pathX, decorate, palettes: PALETTES, paletteKeys: KEYS },
  script,
  onSetup: clearSeq, onExit: clearSeq, onUpdate: updateSeq,
  boss: {
    id: 'kuubou', en: 'KUUBOU', title: 'O DEVORADOR DE ESTRELAS · KUUBOU', bar: 'DEVORADOR DE ESTRELAS KUUBOU', bannerAt: 4.4,
    introLines: [
      { who: 'kuubou', text: '…Eu sou o vazio entre as estrelas. E tenho… fome.', hold: 1 },
      { who: 'hou', text: 'Todas as unidades… não, todos os que estão ouvindo. Este é o nosso céu. Defendam-no!', hold: 0.8 },
      { who: 'ibuki', text: 'Lancer 1. Acabe com a noite.', hold: 0.8 },
    ],
  },
  onBossPhase(p) {
    if (p === 1) {
      radio('rio', 'Seis satélites alimentam o olho! Destrua todos para ele abrir!', { prio: 1 });
      if (spearWhole() && !G.run.spear) after(3, () => { if (G.state !== 'play') return; G.run.spear = true; G.run.laser = 2; G.run.bombs = Math.min(9, G.run.bombs + 2); radio('rio', 'Os seis fragmentos… estão reagindo! A LANÇA está inteira, e está na sua nave!', { prio: 2, hold: 0.8 }); });
    }
    if (p === 2) radio('ibuki', 'O olho abriu! Com tudo, Lancer 1!', { prio: 2 });
    if (p === 3) {
      radio('kuubou', '…Dói… Isto é… dor? …Que… BRILHANTE…', { prio: 2, hold: 1 });
      after(3.4, () => { if (G.state !== 'play') return; crossView('ibuki', { dist: 220, dur: 2.2 }); radio('tsumuji', 'Lancer, Kamaitachi, Ibuki: todo mundo atirando junto! Isso não estava em contrato nenhum!', { prio: 1 }); spawnProp('item', G.rail.d + 380, { kind: 'shield', u: -8, v: 26 }); spawnProp('item', G.rail.d + 440, { kind: 'bomb', u: 10, v: 26 }); });
    }
    if (p === 4 && !G.run.sb) { G.run.sb = true; radio('rio', 'Os satélites se refizeram… mas a energia dele está caindo!', { prio: 1 }); }
  },
  onBossCharge() { if (!G.run.sc) { G.run.sc = true; radio('gantetsu', 'Ele quer engolir você! Saia da frente!', { prio: 2, hold: 1 }); } },
  onBossPartDown(left) { if (left === 3) radio('kota', 'Metade! Tá funcionando!', { prio: 1 }); },
  onBossDying() { radio('kuubou', '…Então… isto… é… a… manhã…', { prio: 2, hold: 1.2 }); },
  clearTime: 12,
  onClear() {
    after(1.8, () => radio('rio', 'A luz… a luz de Amatera está voltando!', { prio: 2, hold: 1 }));
    after(4.4, () => radio('kota', 'CONSEGUIMOS! A GENTE CONSEGUIU!', { prio: 1, hold: 1 }));
    after(6.8, () => radio('hou', 'Esquadrão Lancer… missão cumprida. Voltem para casa.', { hold: 1.4 }));
  },
  onFragment() {}, absent: () => [], rank: { S: 145, A: 112, B: 78, medal: 128 },
  resultNote: (run) => (run.spear ? 'A LANÇA <b>despertou</b>' : 'A lança continuou <b>quebrada</b>'),
  map: { target: 'amatera' },
  briefing: {
    lines: (carry) => [
      { who: 'hou', text: 'Kuubou está devorando Amatera. Se a estrela se apagar, não sobra sistema para salvar.' },
      { who: 'ibuki', text: 'Ele só abre o olho para se alimentar. É a única hora em que pode ser ferido.' },
      { who: 'rio', text: spearWhole(carry) ? 'Temos os seis fragmentos! Montei a lança na proa da sua nave, comandante. Ela vai reconhecer o inimigo.' : 'A lança ainda está incompleta. Vamos ter que confiar no que sempre funcionou: você.' },
      { who: 'gantetsu', text: 'Já voei com muita gente. Este é o melhor esquadrão da minha vida.' },
      { who: 'kota', text: 'Ei, sem discurso de despedida! A gente vai voltar e comer a marmita da minha avó!' },
      { who: 'hou', text: 'Esquadrão Lancer… acabem com esta longa noite. Decolar!' },
    ],
    objective: 'Derrote Kuubou e salve a estrela Amatera',
  },
};
