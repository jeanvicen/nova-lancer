// Character page entries (title → キャラクター). Texts only tell what the player could know at the start;
// anyone marked `known: false` shows as ？？？ until they have been met in the game (campaign.markSeen).
// face: portrait id (portraits.js; null = no face), ship: whose 3D ship the title camera circles while selected.
export const PROFILES = [
  {
    id: 'lancer1', group: 'ESQUADRÃO LANCER', role: 'LANCER 1 · COMANDANTE', nameJa: 'LANCER 1', name: 'LANCER 1', face: null, ship: 'player', known: true,
    stats: [['AFILIAÇÃO', 'NOVO ESQUADRÃO LANCER'], ['NAVE', 'BRANCO, AZUL E LARANJA']],
    text: 'Comandante do novo Esquadrão Lancer. Um jovem ás, formado em primeiro lugar na academia de oficiais e discípulo de Gantetsu. Pilota a nave sucessora que herdou da antiga comandante. Não fala pelo rádio — porque é você.',
    line: null,
  },
  {
    id: 'kota', group: 'ESQUADRÃO LANCER', role: 'LANCER 2', nameJa: 'KOTA', name: 'KOTA', face: 'kota', ship: 'kota', known: true,
    stats: [['ESPÉCIE', 'PANDA-VERMELHO'], ['IDADE', '18'], ['COR', 'LARANJA'], ['PRONOME', 'EU']],
    text: 'Animado, falante e destemido. É habilidoso, mas avança demais e vive sendo perseguido pelos inimigos. Veio do planeta florestal Silva. O broche de estrela no peito é um tesouro recebido do piloto que admirava em um show aéreo na infância.',
    line: 'Isso! Vamos nessa! Comandante, vou ficar bem na sua cola!',
  },
  {
    id: 'gantetsu', group: 'ESQUADRÃO LANCER', role: 'LANCER 3', nameJa: 'GANTETSU', name: 'GANTETSU', face: 'gantetsu', ship: 'gantetsu', known: true,
    stats: [['ESPÉCIE', 'TEXUGO-JAPONÊS'], ['IDADE', '52'], ['COR', 'OLIVA'], ['PRONOME', 'EU']],
    text: 'Silencioso. Quando fala, oferece conselhos breves e precisos. Os óculos e a cicatriz no rosto são sua marca registrada. Veterano do antigo Esquadrão Lancer, treinou a comandante e Kota como instrutor da academia após a dissolução da equipe.',
    line: 'Mantenha a calma. Derrube-os um por um, com precisão.',
  },
  {
    id: 'rio', group: 'ESQUADRÃO LANCER', role: 'LANCER 4', nameJa: 'RIO', name: 'RIO', face: 'rio', ship: 'rio', known: true,
    stats: [['ESPÉCIE', 'LONTRA'], ['IDADE', '24'], ['COR', 'TURQUESA'], ['PRONOME', 'EU']],
    text: 'Responsável pela guerra eletrônica e pela análise. Examina os inimigos com um pequeno monitor sobre um olho. Fala com suavidade, mas decide mais rápido que qualquer um. Veio de uma vila pesqueira do planeta oceânico Aquelia e cresceu ouvindo as lendas da avó.',
    line: 'Deixe a análise comigo. Comandante, apenas olhe para a frente.',
  },
  {
    id: 'hou', group: 'COMANDO', role: 'COMANDO', nameJa: 'HOU', name: 'HOU', face: 'hou', ship: null, known: true,
    stats: [['ESPÉCIE', 'MOCHO-ORELHUDO'], ['IDADE', '64'], ['COR', 'DOURADO'], ['PRONOME', 'EU']],
    text: 'Comandante da nave-mãe Akebono. Rígida, não diz muito pelo rádio. Também é pesquisadora de lendas e deu o nome de Esquadrão Lancer à equipe, inspirada nos lendários “portadores da lança”.',
    line: 'Não force, Lancer 1.',
  },
  {
    id: 'ibuki', group: 'ANTIGO ESQUADRÃO LANCER', role: 'EX-LANCER 1', nameJa: 'IBUKI', name: 'IBUKI', face: 'ibuki', ship: null, known: false,
    stats: [['ESPÉCIE', 'LEOPARDO-DAS-NEVES'], ['IDADE', '38']],
    text: 'Comandante do antigo Esquadrão Lancer, desaparecida há cinco anos. Reapareceu a bordo de uma nave negra, com a mente presa à voz do “patrão”. Voa como ninguém: foi ela quem ensinou a Gantetsu o giro que ele ensinou a você.',
    line: 'Lancer 1. Você voa bem. Não pare agora.',
  },
  {
    id: 'tsumuji', group: 'ESQUADRÃO KAMAITACHI', role: 'KAMAITACHI 1', nameJa: 'TSUMUJI', name: 'TSUMUJI', face: 'tsumuji', ship: null, known: false,
    stats: [['ESPÉCIE', 'DONINHA'], ['POSIÇÃO', 'IRMÃO MAIS VELHO · LÍDER'], ['COR', 'VERDE'], ['PRONOME', 'EU']],
    text: 'Líder do esquadrão mercenário Kamaitachi. O irmão mais velho de três irmãos. Brincalhão, adora provocar. Voa com asas em forma de foice e desequilibra os adversários com anéis de vento (ondas de choque). Foi contratado por alguém a quem chama de “patrão”.',
    line: 'Ei, seus novatos! Nós somos o esquadrão Kamaitachi!',
  },
  {
    id: 'kiri', group: 'ESQUADRÃO KAMAITACHI', role: 'KAMAITACHI 2', nameJa: 'KIRI', name: 'KIRI', face: 'kiri', ship: null, known: false,
    stats: [['ESPÉCIE', 'DONINHA'], ['POSIÇÃO', 'IRMÃ MAIS VELHA'], ['COR', 'CARMESIM']],
    text: 'A irmã mais velha do esquadrão Kamaitachi. Calada e fria. Aproxima-se por trás e corta em linha reta com as asas afiadas.',
    line: '…Vou cortar.',
  },
  {
    id: 'hari', group: 'ESQUADRÃO KAMAITACHI', role: 'KAMAITACHI 3', nameJa: 'HARI', name: 'HARI', face: 'hari', ship: null, known: false,
    stats: [['ESPÉCIE', 'DONINHA'], ['POSIÇÃO', 'CAÇULA · TÉCNICO'], ['COR', 'AMARELO']],
    text: 'O caçula do esquadrão Kamaitachi. Tímido, mas um gênio da manutenção. Durante o combate, conserta as naves do irmão e da irmã com um feixe de reparo.',
    line: 'A-ah… desculpem!',
  },
  {
    id: 'mizuchi', group: 'FERA MECÂNICA', role: 'FERA MECÂNICA', nameJa: 'MIZUCHI', name: 'MIZUCHI', face: 'mizuchi', ship: null, known: false,
    stats: [['LENDA', 'Mizuchi: dragão que vive na água'], ['APARIÇÃO', 'PLANETA AQUELIA']],
    text: 'Uma fera mecânica em forma de dragão, surgida do mar. É muito parecida com o dragão marinho das lendas da avó de Rio, por isso recebeu esse nome. Possui canhões nas costas e dispara um feixe de varredura a partir do núcleo na boca. Fala de modo fragmentado.',
    line: '…Intruso confirmado. Eliminando.',
  },
  {
    id: 'gashadokuro', group: 'FERA MECÂNICA', role: 'FERA MECÂNICA', nameJa: 'GASHADOKURO', name: 'GASHADOKURO', face: 'gashadokuro', ship: null, known: false,
    stats: [['LENDA', 'Gashadokuro: esqueleto gigante'], ['APARIÇÃO', 'SETOR SARGASSO']],
    text: 'Uma fera mecânica em forma de esqueleto gigante, formada pelos destroços reunidos de naves naufragadas no cemitério de naves. Se as articulações dos braços forem destruídas, ela desmorona, mas se recompõe depois de algum tempo. Há um núcleo dentro do crânio.',
    line: '…Ossos insuficientes. Seus ossos também… entregue-os.',
  },
  {
    id: 'tsuchigumo', group: 'FERA MECÂNICA', role: 'FERA MECÂNICA', nameJa: 'TSUCHIGUMO', name: 'TSUCHIGUMO', face: 'tsuchigumo', ship: null, known: false,
    stats: [['LENDA', 'Tsuchigumo: aranha-da-terra'], ['APARIÇÃO', 'PLANETA ARIDIA']],
    text: 'Uma aranha mecânica gigante que dorme sob as ruínas de Aridia. As juntas das patas sustentam a couraça do abdômen: quebre todas e o núcleo aparece. Cospe teias de tiros e investe quando encurralada.',
    line: '…Presa… na… teia…',
  },
  {
    id: 'yukionna', group: 'FERA MECÂNICA', role: 'FERA MECÂNICA', nameJa: 'YUKI-ONNA', name: 'YUKI-ONNA', face: 'yukionna', ship: null, known: false,
    stats: [['LENDA', 'Yuki-onna: mulher da neve'], ['APARIÇÃO', 'PLANETA GLACIA']],
    text: 'Uma fera mecânica de gelo e silêncio que canta no meio da nevasca. Leques de cristal protegem o coração congelado. Seus tiros em espiral são tão bonitos quanto perigosos.',
    line: '…Durmam… na neve…',
  },
  {
    id: 'nue', group: 'FERA MECÂNICA', role: 'FERA MECÂNICA', nameJa: 'NUE', name: 'NUE', face: 'nue', ship: null, known: false,
    stats: [['LENDA', 'Nue: quimera do trovão'], ['APARIÇÃO', 'PLANETA SILVA']],
    text: 'Rosto de macaco, corpo de tigre e cauda de cobra. Vive no olho da tempestade artificial de Silva e chama raios com os tambores que carrega nas costas.',
    line: 'HYOOO… O trovão tem fome!',
  },
  {
    id: 'orochi', group: 'FERA MECÂNICA', role: 'FERA MECÂNICA', nameJa: 'YAMATA NO OROCHI', name: 'YAMATA NO OROCHI', face: 'orochi', ship: null, known: false,
    stats: [['LENDA', 'Yamata no Orochi: serpente de oito cabeças'], ['APARIÇÃO', 'PLANETA IGNIA']],
    text: 'O esqueleto roubado do Sargaço, recoberto de metal derretido na forja de Ignia. Oito cabeças, um só coração. Cabeças cortadas voltam a crescer.',
    line: 'NÓS SOMOS OITO.',
  },
  {
    id: 'kuubou', group: 'FERA MECÂNICA', role: 'FERA MECÂNICA', nameJa: 'KUUBOU', name: 'KUUBOU', face: 'kuubou', ship: null, known: false,
    stats: [['LENDA', 'O vazio entre as estrelas'], ['APARIÇÃO', 'ESTRELA AMATERA']],
    text: 'O “patrão”. Não é máquina nem criatura: é uma fome antiga que devora estrelas e fala dentro da cabeça de quem está sozinho. Só abre o olho para se alimentar.',
    line: '…Que luz pequena vocês são…',
  },
];
