import type { UILanguage } from '../../../i18n/translations';
import type { CardCategory, NebulosaActionId } from '../types';

export interface NebulosaTranslations {
  title: string;
  tagline: string;
  hubDesc: string;
  hubPlayersBadge: string;
  backToHub: string;
  maxPlayersLabel: string;
  timerOff: string;
  timerFast45: string;
  timerNormal75: string;
  lobbyTitle: string;
  waitingPlayers: (count: number, max: number) => string;
  needTwoPlayers: string;
  waitingForHost: string;
  startMatch: string;
  // Tabs
  tabAction: string;
  tabStation: string;
  tabHand: string;
  // Top HUD
  roundLabel: (n: number) => string;
  starPoolLabel: (n: number) => string;
  stationCountLabel: (n: number) => string;
  // Phases & Actions
  chooseActionTitle: string;
  chooseActionSub: string;
  waitingOthers: string;
  readyBadge: string;
  thinkingBadge: string;
  actions: Record<NebulosaActionId, { name: string; normal: string; bonus: string }>;
  categories: Record<CardCategory, string>;
  // Phase UI
  exploreTitle: (keep: number, total: number) => string;
  confirmExploreBtn: (selected: number, keep: number) => string;
  buildTitle: string;
  buildDiscountBadge: string;
  selectCardToBuild: string;
  selectDiscardsPrompt: (need: number, selected: number) => string;
  confirmBuildBtn: string;
  skipBuildBtn: string;
  notEnoughCards: string;
  sellTitle: string;
  sellBonusActive: string;
  sellBtn: (cargoCost: number, vp: number, cards: number) => string;
  finishSellBtn: string;
  noCargoLeft: string;
  cargoBadge: string;
  viewingOpponent: (name: string) => string;
  backToMyStation: string;
  // Live feed
  actionPhasesRevealed: (names: string) => string;
  actionExploreDone: (actor: string, count: number) => string;
  actionBuildDone: (actor: string, cardTitle: string) => string;
  actionProduceDone: string;
  actionSellDone: (actor: string, stars: number, cards: number) => string;
  // End game
  matchFinished: string;
  winnerBanner: (name: string, score: number) => string;
  newMatchSameGroup: string;
  scoreCardVp: string;
  scoreStars: string;
  scoreEndBonuses: string;
  // How to Play (3 short tabs)
  howToPlay: string;
  htpTabBasics: string;
  htpTabActions: string;
  htpTabCards: string;
  htpBasicsP1: string;
  htpBasicsP2: string;
  htpBasicsP3: string;
  htpCardsGreen: string;
  htpCardsPurple: string;
  htpCardsGold: string;
}

const PT: NebulosaTranslations = {
  title: 'ESTAÇÃO NEBULOSA',
  tagline: 'Jogo rápido de cartas espaciais com escolha simultânea de ações e cartas como moeda (2 a 5 jogadores).',
  hubDesc: 'Escolha simultânea de ações e cartas como moeda espacial — fácil de aprender em 1 minuto.',
  hubPlayersBadge: '2–5 jogadores',
  backToHub: 'Hub de Jogos',
  maxPlayersLabel: 'Limite de jogadores',
  timerOff: 'Desligado',
  timerFast45: 'Rápido (45s)',
  timerNormal75: 'Normal (75s)',
  lobbyTitle: 'Doca de Embarque',
  waitingPlayers: (c, m) => `${c}/${m} jogadores na sala`,
  needTwoPlayers: 'Aguardando pelo menos 2 jogadores para começar.',
  waitingForHost: 'Aguardando o anfitrião iniciar a partida...',
  startMatch: 'Iniciar Partida',
  tabAction: 'Ação',
  tabStation: 'Estação',
  tabHand: 'Mão',
  roundLabel: (n) => `Rodada ${n}`,
  starPoolLabel: (n) => `Reserva: ${n} ⭐`,
  stationCountLabel: (n) => `${n}/8 módulos`,
  chooseActionTitle: 'Escolha secreta da rodada',
  chooseActionSub: 'Todos executam as ações escolhidas na ordem fixa. Quem escolher ganha o Bônus!',
  waitingOthers: 'Escolha confirmada! Aguardando os outros jogadores...',
  readyBadge: 'Pronto',
  thinkingBadge: 'Escolhendo...',
  actions: {
    explore: {
      name: 'Explorar',
      normal: 'Compre 2 cartas, fique com 1.',
      bonus: 'Bônus: compre 3 e fique com 2!',
    },
    build: {
      name: 'Construir',
      normal: 'Baixe 1 carta descartando o custo da mão.',
      bonus: 'Bônus: desconto de -1 carta no custo!',
    },
    produce: {
      name: 'Produzir',
      normal: 'Cartas Verdes vazias ganham 1 carga.',
      bonus: 'Bônus: compre +1 carta extra!',
    },
    sell: {
      name: 'Vender',
      normal: 'Troque cargas por ⭐ e cartas nas cartas Roxas.',
      bonus: 'Bônus: +1 ⭐ extra ao vender!',
    },
  },
  categories: {
    production: 'Produção',
    commerce: 'Comércio',
    bonus: 'Bônus',
  },
  exploreTitle: (keep, total) => `Explorar: escolha ${keep} de ${total} carta(s) para ficar`,
  confirmExploreBtn: (sel, keep) => `Confirmar (${sel}/${keep})`,
  buildTitle: 'Construir: toque na carta da mão que deseja baixar',
  buildDiscountBadge: 'Desconto -1 ativo!',
  selectCardToBuild: 'Escolha uma carta da sua mão abaixo para construir ou pule esta fase.',
  selectDiscardsPrompt: (need, sel) =>
    need === 0
      ? 'Custo 0! Toque em Construir para baixar grátis.'
      : `Selecione ${need} outra(s) carta(s) da mão para descartar (${sel}/${need}).`,
  confirmBuildBtn: 'Construir Módulo',
  skipBuildBtn: 'Pular Construção',
  notEnoughCards: 'Cartas insuficientes na mão para pagar o custo.',
  sellTitle: 'Vender: toque em um módulo de Comércio para trocar cargas',
  sellBonusActive: 'Bônus +1 ⭐ na sua 1ª venda!',
  sellBtn: (cargo, vp, cards) =>
    `Vender ${cargo} carga(s) → ${vp > 0 ? `+${vp}⭐` : ''}${vp > 0 && cards > 0 ? ' ' : ''}${cards > 0 ? `+${cards}🃏` : ''}`,
  finishSellBtn: 'Concluir Venda',
  noCargoLeft: 'Sem cargas disponíveis para vender.',
  cargoBadge: '⚡ 1 carga',
  viewingOpponent: (name) => `Estação de ${name}`,
  backToMyStation: 'Voltar à minha estação',
  actionPhasesRevealed: (names) => `Ações da rodada: ${names}`,
  actionExploreDone: (actor, count) => `${actor} explorou e guardou ${count} carta(s)`,
  actionBuildDone: (actor, title) => `${actor} construiu ${title}`,
  actionProduceDone: 'Produção concluída! Módulos verdes receberam cargas.',
  actionSellDone: (actor, stars, cards) =>
    `${actor} vendeu carga: +${stars}⭐${cards > 0 ? ` +${cards}🃏` : ''}`,
  matchFinished: 'Fim da Partida!',
  winnerBanner: (name, score) => `${name} venceu com ${score} ⭐!`,
  newMatchSameGroup: 'Nova partida (mesmo grupo)',
  scoreCardVp: 'Cartas construídas',
  scoreStars: 'Fichas de Estrela',
  scoreEndBonuses: 'Bônus Dourados',
  howToPlay: 'Como Jogar',
  htpTabBasics: 'Resumo',
  htpTabActions: '4 Ações',
  htpTabCards: '3 Tipos',
  htpBasicsP1: 'Você começa com 1 Módulo Inicial na estação e 4 cartas na mão. As próprias cartas da mão pagam o custo para construir novas cartas!',
  htpBasicsP2: 'A cada rodada, todos escolhem secretamente 1 ação. Quando todos confirmarem, apenas as ações escolhidas acontecem na ordem fixa — e quem escolheu ganha o Bônus!',
  htpBasicsP3: 'O jogo termina ao final da rodada em que alguém chegar a 8 cartas construídas ou quando a reserva de ⭐ acabar. Vence quem somar mais pontos!',
  htpCardsGreen: 'Verde (Produção): ganha 1 carga brilhante na fase Produzir (máx. 1 carga por carta).',
  htpCardsPurple: 'Roxo (Comércio): transforma suas cargas em Pontos de Estrela (⭐) e cartas extras na fase Vender.',
  htpCardsGold: 'Dourado (Efeito / Bônus): garante poderes passivos (desconto, compras extras) ou pontos bônus no final da partida.',
};

const EN: NebulosaTranslations = {
  title: 'NEBULA STATION',
  tagline: 'Fast sci-fi card game with simultaneous action selection and cards-as-currency (2 to 5 players).',
  hubDesc: 'Simultaneous action picking and cards-as-currency in space — learn in 1 minute.',
  hubPlayersBadge: '2–5 players',
  backToHub: 'Game Hub',
  maxPlayersLabel: 'Player limit',
  timerOff: 'Off',
  timerFast45: 'Fast (45s)',
  timerNormal75: 'Normal (75s)',
  lobbyTitle: 'Boarding Dock',
  waitingPlayers: (c, m) => `${c}/${m} players in room`,
  needTwoPlayers: 'Waiting for at least 2 players to start.',
  waitingForHost: 'Waiting for the host to start the match...',
  startMatch: 'Start Match',
  tabAction: 'Action',
  tabStation: 'Station',
  tabHand: 'Hand',
  roundLabel: (n) => `Round ${n}`,
  starPoolLabel: (n) => `Pool: ${n} ⭐`,
  stationCountLabel: (n) => `${n}/8 modules`,
  chooseActionTitle: 'Secret round action',
  chooseActionSub: 'Everyone resolves chosen actions in fixed order. Whoever picked it gets the Bonus!',
  waitingOthers: 'Choice locked! Waiting for other players...',
  readyBadge: 'Ready',
  thinkingBadge: 'Choosing...',
  actions: {
    explore: {
      name: 'Explore',
      normal: 'Draw 2 cards, keep 1.',
      bonus: 'Bonus: draw 3 and keep 2!',
    },
    build: {
      name: 'Build',
      normal: 'Play 1 card by discarding its cost from hand.',
      bonus: 'Bonus: -1 card cost discount!',
    },
    produce: {
      name: 'Produce',
      normal: 'Empty Green cards each gain 1 cargo.',
      bonus: 'Bonus: draw +1 extra card!',
    },
    sell: {
      name: 'Sell',
      normal: 'Trade cargo for ⭐ and cards on Purple modules.',
      bonus: 'Bonus: +1 extra ⭐ when selling!',
    },
  },
  categories: {
    production: 'Production',
    commerce: 'Commerce',
    bonus: 'Bonus',
  },
  exploreTitle: (keep, total) => `Explore: pick ${keep} of ${total} card(s) to keep`,
  confirmExploreBtn: (sel, keep) => `Confirm (${sel}/${keep})`,
  buildTitle: 'Build: tap a card in your hand to build it',
  buildDiscountBadge: '-1 discount active!',
  selectCardToBuild: 'Pick a card from your hand below to build, or skip this phase.',
  selectDiscardsPrompt: (need, sel) =>
    need === 0
      ? 'Cost 0! Tap Build to play it for free.'
      : `Select ${need} other card(s) from hand to discard (${sel}/${need}).`,
  confirmBuildBtn: 'Build Module',
  skipBuildBtn: 'Skip Build',
  notEnoughCards: 'Not enough cards in hand to pay the cost.',
  sellTitle: 'Sell: tap a Commerce module to trade cargo',
  sellBonusActive: '+1 ⭐ bonus on your 1st sale!',
  sellBtn: (cargo, vp, cards) =>
    `Sell ${cargo} cargo → ${vp > 0 ? `+${vp}⭐` : ''}${vp > 0 && cards > 0 ? ' ' : ''}${cards > 0 ? `+${cards}🃏` : ''}`,
  finishSellBtn: 'Finish Selling',
  noCargoLeft: 'No cargo left to sell.',
  cargoBadge: '⚡ 1 cargo',
  viewingOpponent: (name) => `${name}'s Station`,
  backToMyStation: 'Back to my station',
  actionPhasesRevealed: (names) => `Round actions: ${names}`,
  actionExploreDone: (actor, count) => `${actor} explored and kept ${count} card(s)`,
  actionBuildDone: (actor, title) => `${actor} built ${title}`,
  actionProduceDone: 'Production complete! Green modules gained cargo.',
  actionSellDone: (actor, stars, cards) =>
    `${actor} sold cargo: +${stars}⭐${cards > 0 ? ` +${cards}🃏` : ''}`,
  matchFinished: 'Match Over!',
  winnerBanner: (name, score) => `${name} won with ${score} ⭐!`,
  newMatchSameGroup: 'New match (same group)',
  scoreCardVp: 'Built cards',
  scoreStars: 'Star tokens',
  scoreEndBonuses: 'Gold bonuses',
  howToPlay: 'How to Play',
  htpTabBasics: 'Basics',
  htpTabActions: '4 Actions',
  htpTabCards: '3 Types',
  htpBasicsP1: 'Start with 1 Starter Module in your station and 4 cards in hand. Cards in your hand are the currency to pay for building new cards!',
  htpBasicsP2: 'Each round, everyone secretly picks 1 action. Once all lock in, only chosen actions happen in fixed order — and whoever picked it gets the Bonus!',
  htpBasicsP3: 'The game ends after a round where someone reaches 8 built cards or the shared ⭐ pool runs out. Highest total score wins!',
  htpCardsGreen: 'Green (Production): gains 1 glowing cargo in the Produce phase (max 1 cargo per card).',
  htpCardsPurple: 'Purple (Commerce): turns cargo into Star Points (⭐) and bonus cards in the Sell phase.',
  htpCardsGold: 'Gold (Effect / Bonus): grants passive perks (discounts, extra draws) or end-game bonus points.',
};

const FR: NebulosaTranslations = {
  title: 'STATION NÉBULEUSE',
  tagline: 'Jeu de cartes spatial rapide à choix simultané d’actions et cartes-monnaie (2 à 5 joueurs).',
  hubDesc: 'Choix simultané d’actions et cartes-monnaie dans l’espace — appris en 1 minute.',
  hubPlayersBadge: '2–5 joueurs',
  backToHub: 'Hub de Jeux',
  maxPlayersLabel: 'Limite de joueurs',
  timerOff: 'Désactivé',
  timerFast45: 'Rapide (45s)',
  timerNormal75: 'Normal (75s)',
  lobbyTitle: 'Quai d’Embarquement',
  waitingPlayers: (c, m) => `${c}/${m} joueurs dans le salon`,
  needTwoPlayers: 'En attente d’au moins 2 joueurs pour démarrer.',
  waitingForHost: 'En attente que l’hôte lance la partie...',
  startMatch: 'Lancer la Partie',
  tabAction: 'Action',
  tabStation: 'Station',
  tabHand: 'Main',
  roundLabel: (n) => `Manche ${n}`,
  starPoolLabel: (n) => `Réserve : ${n} ⭐`,
  stationCountLabel: (n) => `${n}/8 modules`,
  chooseActionTitle: 'Choix secret de la manche',
  chooseActionSub: 'Tous jouent les actions choisies dans l’ordre fixe. Celui qui l’a choisie gagne le Bonus !',
  waitingOthers: 'Choix confirmé ! En attente des autres joueurs...',
  readyBadge: 'Prêt',
  thinkingBadge: 'Réfléchit...',
  actions: {
    explore: {
      name: 'Explorer',
      normal: 'Piochez 2 cartes, gardez-en 1.',
      bonus: 'Bonus : piochez 3 et gardez-en 2 !',
    },
    build: {
      name: 'Construire',
      normal: 'Posez 1 carte en défaussant son coût.',
      bonus: 'Bonus : réduction de -1 carte !',
    },
    produce: {
      name: 'Produire',
      normal: 'Les cartes Vertes vides gagnent 1 cargaison.',
      bonus: 'Bonus : piochez +1 carte !',
    },
    sell: {
      name: 'Vendre',
      normal: 'Échangez vos cargaisons contre ⭐ et cartes.',
      bonus: 'Bonus : +1 ⭐ bonus à la vente !',
    },
  },
  categories: {
    production: 'Production',
    commerce: 'Commerce',
    bonus: 'Bonus',
  },
  exploreTitle: (keep, total) => `Explorer : gardez ${keep} carte(s) sur ${total}`,
  confirmExploreBtn: (sel, keep) => `Confirmer (${sel}/${keep})`,
  buildTitle: 'Construire : touchez la carte à poser',
  buildDiscountBadge: 'Réduction -1 active !',
  selectCardToBuild: 'Choisissez une carte en main à bâtir ou passez cette phase.',
  selectDiscardsPrompt: (need, sel) =>
    need === 0
      ? 'Coût 0 ! Touchez Construire pour poser gratuitement.'
      : `Sélectionnez ${need} autre(s) carte(s) à défausser (${sel}/${need}).`,
  confirmBuildBtn: 'Construire le Module',
  skipBuildBtn: 'Passer',
  notEnoughCards: 'Pas assez de cartes en main pour payer le coût.',
  sellTitle: 'Vendre : touchez un module de Commerce pour vendre',
  sellBonusActive: 'Bonus +1 ⭐ sur votre 1re vente !',
  sellBtn: (cargo, vp, cards) =>
    `Vendre ${cargo} carg. → ${vp > 0 ? `+${vp}⭐` : ''}${vp > 0 && cards > 0 ? ' ' : ''}${cards > 0 ? `+${cards}🃏` : ''}`,
  finishSellBtn: 'Terminer la Vente',
  noCargoLeft: 'Aucune cargaison restante.',
  cargoBadge: '⚡ 1 carg.',
  viewingOpponent: (name) => `Station de ${name}`,
  backToMyStation: 'Retour à ma station',
  actionPhasesRevealed: (names) => `Actions de la manche : ${names}`,
  actionExploreDone: (actor, count) => `${actor} a exploré et gardé ${count} carte(s)`,
  actionBuildDone: (actor, title) => `${actor} a construit ${title}`,
  actionProduceDone: 'Production terminée ! Les modules verts ont reçu des cargaisons.',
  actionSellDone: (actor, stars, cards) =>
    `${actor} a vendu : +${stars}⭐${cards > 0 ? ` +${cards}🃏` : ''}`,
  matchFinished: 'Fin de Partie !',
  winnerBanner: (name, score) => `${name} gagne avec ${score} ⭐ !`,
  newMatchSameGroup: 'Nouvelle partie (même groupe)',
  scoreCardVp: 'Cartes bâties',
  scoreStars: 'Jetons Étoile',
  scoreEndBonuses: 'Bonus Dorés',
  howToPlay: 'Comment Jouer',
  htpTabBasics: 'Résumé',
  htpTabActions: '4 Actions',
  htpTabCards: '3 Types',
  htpBasicsP1: 'Démarrez avec 1 Module Initial et 4 cartes en main. Vos propres cartes servent de monnaie pour payer le coût de construction !',
  htpBasicsP2: 'À chaque manche, chacun choisit secrètement 1 action. Seules les actions choisies s’exécutent dans l’ordre fixe — avec un Bonus pour qui l’a choisie !',
  htpBasicsP3: 'La partie finit à la fin de la manche où quelqu’un atteint 8 modules bâtis ou que la réserve de ⭐ est vide. Le plus haut score gagne !',
  htpCardsGreen: 'Vert (Production) : reçoit 1 cargaison lumineuse en phase Produire (max 1 par carte).',
  htpCardsPurple: 'Violet (Commerce) : convertit les cargaisons en Étoiles (⭐) et cartes bonus en phase Vendre.',
  htpCardsGold: 'Doré (Effet / Bonus) : donne des pouvoirs passifs (réduction, pioches) ou des points bonus en fin de partie.',
};

const MAP: Record<UILanguage, NebulosaTranslations> = { pt: PT, en: EN, fr: FR };

export function getNebulosaTranslations(lang: UILanguage): NebulosaTranslations {
  return MAP[lang] ?? PT;
}
