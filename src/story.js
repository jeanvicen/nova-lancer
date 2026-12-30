// The endings and the spear: all six fragments (carried by this story, or picked up at least once in any run)
// turn the last battle and the epilogue into the true ones.
import { G } from './core.js';
import { CAMP, progress } from './campaign.js';

const FRAGMENT_STAGES = ['azure', 'violet', 'amber', 'white', 'emerald', 'scarlet'];
export function spearWhole(carry = CAMP.mode === 'story' ? CAMP.carry : null) {
  const P = progress(), bits = (carry?.frags || 0) | (G.run?.frags || 0);
  return FRAGMENT_STAGES.every((id, i) => (bits >> i) & 1 || P.found[id]);
}
export const fragmentCount = () => FRAGMENT_STAGES.filter(id => progress().found[id]).length;

export const ENDING = [
  'A luz de Amatera voltou devagar, como quem acorda de um pesadelo.\n\nEm Aquelia, o mar ficou dourado. Em Glacia, a neve brilhou. Em Silva, a chuva parou de vez.',
  'Ibuki foi recebida na nave-mãe Akebono por uma tripulação inteira em posição de sentido.\n\nNinguém disse nada. Gantetsu apenas entregou a ela uma xícara de chá, cinco anos atrasada.',
  'Os Kamaitachi foram embora antes da festa. Deixaram um bilhete:\n“Não somos amigos. Mas se precisarem, a primeira é de graça.”',
  'Kota levou o esquadrão inteiro para almoçar na casa da avó.\n\nRio analisou a receita. A avó não revelou o segredo.',
  'Mas no hangar, à noite, os fragmentos da lança ainda pulsavam. Incompletos. Como se faltasse contar uma parte da história…\n\nFIM\n\n(Reúna os 6 fragmentos da lança para ver o final verdadeiro.)',
];
export const TRUE_ENDING = [
  'A lança atravessou a noite.\n\nPor um instante, todos os que olhavam para o céu, em todos os planetas, viram a mesma coisa: uma linha de luz ligando a escuridão ao sol.',
  'Rio encontrou depois, nos registros mais antigos de Aquelia, a lenda completa:\n“O portador da lança não é o mais forte. É aquele que ninguém deixa voar sozinho.”',
  'Hou leu a frase três vezes, tirou os óculos e fingiu que era poeira.',
  'Ibuki recusou o comando pela segunda vez.\n“Esquadrão Lancer tem quatro lugares. Eu fico com o quinto.”\n\nGantetsu sorriu. Kota jura que tem foto.',
  'A lança voltou a ser luz e se espalhou pelas seis moradas de onde veio, à espera de outra noite longa.\n\nAté lá, há patrulhas a voar, medalhas a ganhar e a marmita da avó de Kota esperando.',
  'Obrigado por voar conosco, Lancer 1.\n\nO amanhecer é seu.\n\nFIM',
];
