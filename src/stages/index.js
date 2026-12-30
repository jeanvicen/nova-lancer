// Stage definitions in story order. A definition holds everything one mission needs; azure.js is the reference
// for a planet, violet.js for space; missions 3–7 share their helpers and obstacles through kit.js.
//   id, no, title, place, sub, resultSub      names for banners and panels
//   music, bossMusic (default 'boss'), bossAt, checkpoints, wingRearAt     course pacing (bossAt: restarts past it skip the stage music)
//   attract                                    rail range for the title fly-through (first stage only)
//   world: { zoneW, pathX, terrainHeight, faceColor, decorate, palettes, paletteKeys, water, clouds }
//          or { space: true | { band }, zoneW, pathX, decorate, palettes, paletteKeys } (no terrain, sea or gravity;
//          nebula sky — see world.useStageWorld)
//   script(at)                                 registers events with at(distance, fn) and schedules props
//   onSetup(d, run), onClear(run), absent(run) hooks around (re)starts and the clear sequence
//   onUpdate(dt, gameplay), onExit()           every simulated frame (the stage's own actors); when another stage is loaded
//   warm()                                     objects whose shaders to compile while the screen is black before the mission
//   boss: { id, en, title, bar, introLines: [{ who, text, hold }], bannerAt }
//          + onBossPhase(p) / onBossCharge() / onBossDying() / onBossPartDown(partsLeft)
//   clearTime, clearShot(t, cam, ship)         length of the clear orbit (default 8.5 s); a camera of its own (return true)
//   onFragment()                               reaction to the spear fragment
//   rank: { S, A, B, medal }, resultNote(run)  results screen
//   map: { target }                            star-map body highlighted in the briefing (see screens.js)
//   briefing: { lines: [{ who, text }] | (carry) => lines, objective }, talk: [{ who, text }] (story mode, after the results)
//   squadAfter(run, squad)                     wingmen still under repair when the next stage starts (bit 0 = Kota)
//   botTargets(), botSteer()                   dev-build test bot: extra things to shoot; a (u, v) to steer for
import azure from './azure.js';
import violet from './violet.js';
import amber from './amber.js';
import white from './white.js';
import emerald from './emerald.js';
import scarlet from './scarlet.js';
import night from './night.js';

// The seven missions of the story, in order. `def` is the stage definition once the mission has been built.
export const MISSIONS = [
  { no: 1, id: 'azure', title: 'COSTA AZUL', place: 'PLANETA AQUELIA', def: azure },
  { no: 2, id: 'violet', title: 'SARGAÇO VIOLETA', place: 'SETOR SARGASSO', def: violet },
  { no: 3, id: 'amber', title: 'DUNAS ÂMBAR', place: 'PLANETA ARIDIA', def: amber },
  { no: 4, id: 'white', title: 'SILÊNCIO BRANCO', place: 'PLANETA GLACIA', def: white },
  { no: 5, id: 'emerald', title: 'TEMPESTADE ESMERALDA', place: 'PLANETA SILVA', def: emerald },
  { no: 6, id: 'scarlet', title: 'FORJA ESCARLATE', place: 'PLANETA IGNIA', def: scarlet },
  { no: 7, id: 'night', title: 'NOITE LONGA', place: 'ESTRELA AMATERA', def: night },
];

export const STAGES = MISSIONS.filter(m => m.def).map(m => m.def);

// Title → ストーリー → プロローグ (also shown once before the first briefing). One string per page.
export const PROLOGUE = [
  'Há 5 anos.\nUma anomalia atingiu uma equipe de pesquisa da União nas ruínas antigas do planeta gelado Glacia.\nA comandante do esquadrão de elite Lancer, que fazia a escolta, ficou para trás nas ruínas para permitir a fuga da equipe — e nunca voltou.\nO caso foi tratado como acidente, e o esquadrão Lancer foi dissolvido.',
  'E agora.\nSob o comando de Hou, o esquadrão Lancer renasceu.\nVocê pilota sua nave de comando, a Lancer 1.',
  'Um dia, um exército de máquinas não identificado surge no planeta oceânico Aquelia.',
];
