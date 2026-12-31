import type { UILanguage } from '../../../i18n/translations';
import type { BuildingType, GoodsType } from '../types';

export interface AlamedaTranslations {
  title: string;
  tagline: string;
  backToHub: string;
  hubTitle: string;
  hubSubtitle: string;
  hubQuickJoin: string;
  hubQuickJoinPlaceholder: string;
  hubQuickJoinBtn: string;
  hubCodigoSecretoDesc: string;
  hubAlamedaDesc: string;
  hubComingSoonTitle: string;
  hubComingSoonDesc: string;
  hubPlayBtn: string;
  hubPlayersBadge2to6: string;
  hubPlayersBadgeCS: string;
  // Home / Lobby
  durationLabel: string;
  durationFast: string;
  durationFastDesc: string;
  durationClassic: string;
  durationClassicDesc: string;
  maxPlayersLabel: string;
  timerOff: string;
  timerFast60: string;
  timerNormal90: string;
  lobbyTitle: string;
  waitingPlayers: (count: number, max: number) => string;
  needTwoPlayers: string;
  waitingForHost: string;
  startMatch: string;
  // Board & HUD
  epochLabel: (epoch: number, total: number) => string;
  roundLabel: (round: number) => string;
  yourTurn: string;
  waitingForTurn: (name: string) => string;
  marketTitle: string;
  bayLabel: (n: number) => string;
  emptyBay: string;
  yourMapTitle: string;
  viewingOpponentMap: (name: string) => string;
  backToMyMap: string;
  plazaName: string;
  yourDice: string;
  selectDieHint: string;
  dieUsed: string;
  adjustTokens: string;
  coins: string;
  stockTitle: (count: number) => string;
  stockEmpty: string;
  warehouseTitle: string;
  // Actions
  comboBanner: string;
  skipCombo: string;
  buyWithCoinsBtn: string;
  buyWithCoinsActive: string;
  cancel: string;
  restForTokensBtn: string;
  dispatchBtn: (goodsName: string, count: number) => string;
  tapBayHint: (bay: number) => string;
  tapHexHint: string;
  // Buildings
  buildings: Record<BuildingType, { name: string; short: string; effect: string }>;
  goods: Record<GoodsType, string>;
  districtName: (idx: number) => string;
  // Live actions
  actionTakeMarket: (actor: string, bName: string, bay: number) => string;
  actionBuild: (actor: string, bName: string, pts: number) => string;
  actionBuildCombo: (actor: string, bName: string) => string;
  actionDistrictBonus: (actor: string, bName: string, pts: number) => string;
  actionDispatch: (actor: string, sacks: number, gName: string, pts: number) => string;
  actionRest: (actor: string) => string;
  actionBuyCoins: (actor: string, bName: string, bay: number) => string;
  actionTimeout: (actor: string) => string;
  // End game
  matchFinished: string;
  winnerBanner: (name: string, score: number) => string;
  newMatchSameGroup: string;
  scoreBuildings: string;
  scoreFarmCombos: string;
  scoreDistricts: string;
  scoreGoodsDelivered: string;
  scoreEndCoins: string;
  scoreEndGoods: string;
  scoreEndLargestGroup: string;
  // How to Play (4 tabs)
  howToPlay: string;
  htpTabGoal: string;
  htpTabBuildings: string;
  htpTabDice: string;
  htpTabScoring: string;
  htpGoalP1: string;
  htpGoalP2: string;
  htpGoalP3: string;
  htpDiceP1: string;
  htpDiceP2: string;
  htpDiceP3: string;
  htpDiceP4: string;
  htpDiceAdjust: string;
  htpDiceCoins: string;
  htpScoreP1: string;
  htpScoreP2: string;
  htpScoreP3: string;
}

const PT: AlamedaTranslations = {
  title: 'ALAMEDA COLONIAL',
  tagline: 'Construa sua vila colonial em um mapa hexagonal usando dados, combos e rotas de produção (2 a 6 jogadores).',
  backToHub: 'Hub de Jogos',
  hubTitle: 'SALA DE JOGOS',
  hubSubtitle: 'Escolha um jogo multiplayer para jogar no celular com amigos — sem cadastro.',
  hubQuickJoin: 'Já tem um código de sala?',
  hubQuickJoinPlaceholder: 'Ex.: K7M4',
  hubQuickJoinBtn: 'Abrir Sala',
  hubCodigoSecretoDesc: 'Associação de palavras em 2 ou 3 equipes + Modo Dupla cooperativo.',
  hubAlamedaDesc: 'Dados, mercado central e combos em um mapa hexagonal colonial.',
  hubComingSoonTitle: 'Em breve',
  hubComingSoonDesc: 'Espaço reservado para o próximo jogo multiplayer da coleção.',
  hubPlayBtn: 'Jogar',
  hubPlayersBadge2to6: '2–6 jogadores',
  hubPlayersBadgeCS: '2+ jogadores',
  durationLabel: 'Duração da Partida',
  durationFast: 'Rápida (3 Épocas)',
  durationFastDesc: '3 Épocas × 3 rodadas • Ideal para 5–6 jogadores',
  durationClassic: 'Clássica (4 Épocas)',
  durationClassicDesc: '4 Épocas × 3 rodadas • Recomendada',
  maxPlayersLabel: 'Limite de jogadores',
  timerOff: 'Desligado',
  timerFast60: 'Rápido (60s)',
  timerNormal90: 'Normal (90s)',
  lobbyTitle: 'Lobby da Vila',
  waitingPlayers: (count, max) => `${count}/${max} jogadores na sala`,
  needTwoPlayers: 'Aguardando pelo menos 2 jogadores para começar.',
  waitingForHost: 'Aguardando o anfitrião iniciar a partida...',
  startMatch: 'Iniciar Partida',
  epochLabel: (e, total) => `Época ${e}/${total}`,
  roundLabel: (r) => `Rodada ${r}/3`,
  yourTurn: 'Sua vez! Toque em um dado',
  waitingForTurn: (name) => `Vez de ${name}...`,
  marketTitle: 'Mercado Central',
  bayLabel: (n) => `Baia ${n}`,
  emptyBay: 'Vazia',
  yourMapTitle: 'Sua Vila Colonial',
  viewingOpponentMap: (name) => `Espiando mapa de ${name}`,
  backToMyMap: 'Voltar ao meu mapa',
  plazaName: 'Praça Inicial',
  yourDice: 'Seus Dados',
  selectDieHint: 'Toque em um dado para ver os destinos destacados',
  dieUsed: 'Usado',
  adjustTokens: 'Ajustes (±1)',
  coins: 'Moedas',
  stockTitle: (c) => `Estoque (${c}/3)`,
  stockEmpty: 'Pegue peças no Mercado usando um dado',
  warehouseTitle: 'Armazém',
  comboBanner: 'Combo do Sobrado! Toque em uma peça do estoque e construa grátis em um hexágono destacado.',
  skipCombo: 'Pular combo',
  buyWithCoinsBtn: 'Comprar peça (2 moedas)',
  buyWithCoinsActive: 'Toque em qualquer baia do Mercado para comprar (2 moedas)',
  cancel: 'Cancelar',
  restForTokensBtn: 'Descanso (+2 ajustes ±1)',
  dispatchBtn: (g, c) => `Despachar ${c}× ${g} (+${c * 3} pts)`,
  tapBayHint: (bay) => `Toque em uma peça da Baia ${bay} para recolher`,
  tapHexHint: 'Toque em um hexágono destacado no mapa para construir',
  buildings: {
    farm: { name: 'Fazenda', short: 'Fazenda', effect: '+2 pts + 1 pt por Fazenda conectada no bairro' },
    mill: { name: 'Engenho', short: 'Engenho', effect: '+1 saca de produção (café, açúcar ou cacau)' },
    workshop: { name: 'Oficina', short: 'Oficina', effect: '+2 fichas de ajuste (±1) imediatas' },
    manor: { name: 'Sobrado', short: 'Sobrado', effect: 'Combo! Constrói +1 peça extra do estoque grátis' },
    port: { name: 'Porto / Estrada', short: 'Porto', effect: 'Entrega até 2 sacas (+3 pts/+1 moeda) e melhora ordem' },
    chapel: { name: 'Capela / Câmara', short: 'Capela', effect: '+3 pts imediatos e +1 moeda colonial' },
  },
  goods: {
    coffee: 'Café',
    sugar: 'Açúcar',
    cocoa: 'Cacau',
  },
  districtName: (idx) => ['Norte', 'Leste', 'Oeste', 'Sul-Oeste', 'Sul-Leste'][idx] ?? `Bairro ${idx + 1}`,
  actionTakeMarket: (actor, bName, bay) => `${actor} pegou ${bName} da Baia ${bay}`,
  actionBuild: (actor, bName, pts) => `${actor} construiu ${bName}${pts > 0 ? ` (+${pts} pts)` : ''}`,
  actionBuildCombo: (actor, bName) => `${actor} construiu ${bName} e ativou COMBO!`,
  actionDistrictBonus: (actor, bName, pts) => `${actor} construiu ${bName} e completou um bairro! (+${pts} pts)`,
  actionDispatch: (actor, sacks, gName, pts) => `${actor} despachou ${sacks}× ${gName} (+${pts} pts)`,
  actionRest: (actor) => `${actor} descansou e ganhou +2 fichas de ajuste`,
  actionBuyCoins: (actor, bName, bay) => `${actor} comprou ${bName} da Baia ${bay} com 2 moedas`,
  actionTimeout: (actor) => `Tempo esgotado para ${actor} (+2 ajustes automáticos)`,
  matchFinished: 'Fim da Partida!',
  winnerBanner: (name, score) => `${name} venceu com ${score} pontos!`,
  newMatchSameGroup: 'Nova partida (mesmo grupo)',
  scoreBuildings: 'Construções',
  scoreFarmCombos: 'Combos Fazenda',
  scoreDistricts: 'Bairros fechados',
  scoreGoodsDelivered: 'Sacas entregues',
  scoreEndCoins: 'Moedas finais',
  scoreEndGoods: 'Sacas restantes',
  scoreEndLargestGroup: 'Maior vila conectada',
  howToPlay: 'Como Jogar',
  htpTabGoal: 'Objetivo',
  htpTabBuildings: '6 Construções',
  htpTabDice: 'Dados & Ações',
  htpTabScoring: 'Pontuação',
  htpGoalP1: 'Em Alameda Colonial, você expande sua própria vila em um mapa hexagonal de 19 espaços a partir da Praça Inicial central.',
  htpGoalP2: 'A cada rodada, todos rolam 2 dados pessoais. Use seus dados para coletar peças do Mercado Central, construir em hexágonos vizinhos e gerar combos!',
  htpGoalP3: 'O mapa possui 5 bairros: completar todos os hexágonos de um bairro dá bônus imediato (8, 6, 5 ou 4 pts — maior quanto mais cedo!).',
  htpDiceP1: '1. Recolher do Mercado: use o valor do dado para pegar 1 peça da baia 1–6 para seu estoque (máx. 3).',
  htpDiceP2: '2. Construir no Mapa: coloque uma peça do estoque em um hexágono adjacente que bata com o tipo e o número do dado.',
  htpDiceP3: '3. Despachar Produção: venda todas as sacas de um mesmo tipo (+3 pts e +1 moeda por saca).',
  htpDiceP4: '4. Descanso: troque qualquer dado por +2 fichas de ajuste (±1).',
  htpDiceAdjust: 'Fichas de ajuste (±1): alteram qualquer dado em +1 ou -1 (dando a volta 6 ↔ 1).',
  htpDiceCoins: 'Moedas coloniais: 2 moedas permitem comprar 1 peça extra de qualquer baia (1× por turno, sem gastar dado).',
  htpScoreP1: 'Durante o jogo: pontos imediatos de Fazendas (+combos), Capelas (+3), entregas de sacas (+3 cada) e conclusão de bairros (até +8).',
  htpScoreP2: 'Ao final da última Época: +1 pt por moeda restante, +1 pt por saca restante e +1 pt por hexágono do seu maior grupo conectado.',
  htpScoreP3: 'O Porto/Estrada também avança sua prioridade na ordem de turno das próximas rodadas!',
};

const EN: AlamedaTranslations = {
  title: 'ALAMEDA COLONIAL',
  tagline: 'Build your colonial village on a hexagonal map using dice, combos, and trade routes (2 to 6 players).',
  backToHub: 'Game Hub',
  hubTitle: 'GAME HUB',
  hubSubtitle: 'Pick a real-time multiplayer game to play on mobile with friends — no sign-up.',
  hubQuickJoin: 'Have a room code?',
  hubQuickJoinPlaceholder: 'E.g. K7M4',
  hubQuickJoinBtn: 'Open Room',
  hubCodigoSecretoDesc: 'Word association in 2 or 3 teams + 2-player co-op Duet Mode.',
  hubAlamedaDesc: 'Dice drafting, central market, and combos on a colonial hex map.',
  hubComingSoonTitle: 'Coming soon',
  hubComingSoonDesc: 'Reserved slot for the next multiplayer game in the collection.',
  hubPlayBtn: 'Play',
  hubPlayersBadge2to6: '2–6 players',
  hubPlayersBadgeCS: '2+ players',
  durationLabel: 'Match Length',
  durationFast: 'Fast (3 Epochs)',
  durationFastDesc: '3 Epochs × 3 rounds • Great for 5–6 players',
  durationClassic: 'Classic (4 Epochs)',
  durationClassicDesc: '4 Epochs × 3 rounds • Recommended',
  maxPlayersLabel: 'Player limit',
  timerOff: 'Off',
  timerFast60: 'Fast (60s)',
  timerNormal90: 'Normal (90s)',
  lobbyTitle: 'Village Lobby',
  waitingPlayers: (count, max) => `${count}/${max} players in room`,
  needTwoPlayers: 'Waiting for at least 2 players to start.',
  waitingForHost: 'Waiting for the host to start the match...',
  startMatch: 'Start Match',
  epochLabel: (e, total) => `Epoch ${e}/${total}`,
  roundLabel: (r) => `Round ${r}/3`,
  yourTurn: 'Your turn! Tap a die',
  waitingForTurn: (name) => `${name}'s turn...`,
  marketTitle: 'Central Market',
  bayLabel: (n) => `Bay ${n}`,
  emptyBay: 'Empty',
  yourMapTitle: 'Your Colonial Village',
  viewingOpponentMap: (name) => `Peeking at ${name}'s map`,
  backToMyMap: 'Back to my map',
  plazaName: 'Central Plaza',
  yourDice: 'Your Dice',
  selectDieHint: 'Tap a die to highlight valid destinations',
  dieUsed: 'Used',
  adjustTokens: 'Adjust (±1)',
  coins: 'Coins',
  stockTitle: (c) => `Stock (${c}/3)`,
  stockEmpty: 'Draft tiles from the Market using a die',
  warehouseTitle: 'Warehouse',
  comboBanner: 'Manor Combo! Tap a stock tile and build it for free on any highlighted hex.',
  skipCombo: 'Skip combo',
  buyWithCoinsBtn: 'Buy tile (2 coins)',
  buyWithCoinsActive: 'Tap any Market bay to buy a tile (2 coins)',
  cancel: 'Cancel',
  restForTokensBtn: 'Rest (+2 adjust ±1)',
  dispatchBtn: (g, c) => `Ship ${c}× ${g} (+${c * 3} pts)`,
  tapBayHint: (bay) => `Tap a tile in Bay ${bay} to draft it`,
  tapHexHint: 'Tap a highlighted hex on your map to build',
  buildings: {
    farm: { name: 'Farm', short: 'Farm', effect: '+2 pts + 1 pt per connected Farm in same district' },
    mill: { name: 'Sugar Mill', short: 'Mill', effect: '+1 production sack (coffee, sugar, or cocoa)' },
    workshop: { name: 'Workshop', short: 'Workshop', effect: '+2 immediate adjust tokens (±1)' },
    manor: { name: 'Manor', short: 'Manor', effect: 'Combo! Immediately build 1 extra stock tile for free' },
    port: { name: 'Port / Road', short: 'Port', effect: 'Auto-ships up to 2 sacks (+3 pts/+1 coin) & boosts turn order' },
    chapel: { name: 'Chapel / Hall', short: 'Chapel', effect: '+3 immediate pts and +1 colonial coin' },
  },
  goods: {
    coffee: 'Coffee',
    sugar: 'Sugar',
    cocoa: 'Cocoa',
  },
  districtName: (idx) => ['North', 'East', 'West', 'Southwest', 'Southeast'][idx] ?? `District ${idx + 1}`,
  actionTakeMarket: (actor, bName, bay) => `${actor} drafted ${bName} from Bay ${bay}`,
  actionBuild: (actor, bName, pts) => `${actor} built ${bName}${pts > 0 ? ` (+${pts} pts)` : ''}`,
  actionBuildCombo: (actor, bName) => `${actor} built ${bName} and triggered a COMBO!`,
  actionDistrictBonus: (actor, bName, pts) => `${actor} built ${bName} and completed a district! (+${pts} pts)`,
  actionDispatch: (actor, sacks, gName, pts) => `${actor} shipped ${sacks}× ${gName} (+${pts} pts)`,
  actionRest: (actor) => `${actor} rested for +2 adjust tokens`,
  actionBuyCoins: (actor, bName, bay) => `${actor} bought ${bName} from Bay ${bay} for 2 coins`,
  actionTimeout: (actor) => `Time's up for ${actor} (+2 auto adjust tokens)`,
  matchFinished: 'Match Over!',
  winnerBanner: (name, score) => `${name} won with ${score} points!`,
  newMatchSameGroup: 'New match (same group)',
  scoreBuildings: 'Buildings',
  scoreFarmCombos: 'Farm combos',
  scoreDistricts: 'Districts',
  scoreGoodsDelivered: 'Goods shipped',
  scoreEndCoins: 'Remaining coins',
  scoreEndGoods: 'Remaining sacks',
  scoreEndLargestGroup: 'Largest connected group',
  howToPlay: 'How to Play',
  htpTabGoal: 'Goal',
  htpTabBuildings: '6 Buildings',
  htpTabDice: 'Dice & Actions',
  htpTabScoring: 'Scoring',
  htpGoalP1: 'In Alameda Colonial, expand your own village across a 19-hex honeycomb starting from the Central Plaza.',
  htpGoalP2: 'Each round, everyone rolls 2 personal dice. Spend dice to draft tiles from the Central Market, build on adjacent hexes, and chain combos!',
  htpGoalP3: 'The map has 5 districts: completing all hexes in a district awards an immediate bonus (8, 6, 5, or 4 pts — bigger earlier!).',
  htpDiceP1: '1. Draft from Market: use a die value to take 1 tile from bay 1–6 into your stock (max 3).',
  htpDiceP2: '2. Build on Map: place a stock tile on an adjacent hex matching both building type and die value.',
  htpDiceP3: '3. Ship Goods: sell all sacks of one type (+3 pts and +1 coin per sack).',
  htpDiceP4: '4. Rest: trade any die for +2 adjust tokens (±1).',
  htpDiceAdjust: 'Adjust tokens (±1): shift any die by +1 or -1 (wrapping 6 ↔ 1).',
  htpDiceCoins: 'Colonial coins: 2 coins buy 1 extra tile from any bay (1× per turn, no die needed).',
  htpScoreP1: 'During play: immediate points from Farms (+combos), Chapels (+3), shipped sacks (+3 each), and completed districts (up to +8).',
  htpScoreP2: 'End-game bonuses: +1 pt per remaining coin, +1 pt per remaining sack, and +1 pt per hex in your largest connected group.',
  htpScoreP3: 'Ports/Roads also move you up in turn order for upcoming rounds!',
};

const FR: AlamedaTranslations = {
  title: 'ALAMEDA COLONIAL',
  tagline: 'Bâtissez votre village colonial sur une carte hexagonale avec dés, combos et commerce (2 à 6 joueurs).',
  backToHub: 'Hub de Jeux',
  hubTitle: 'SALON DE JEUX',
  hubSubtitle: 'Choisissez un jeu multijoueur en temps réel sur mobile — sans inscription.',
  hubQuickJoin: 'Vous avez un code de salon ?',
  hubQuickJoinPlaceholder: 'Ex. : K7M4',
  hubQuickJoinBtn: 'Ouvrir',
  hubCodigoSecretoDesc: 'Association de mots en 2 ou 3 équipes + Mode Duo coopératif.',
  hubAlamedaDesc: 'Dés, marché central et combos sur une carte hexagonale coloniale.',
  hubComingSoonTitle: 'Bientôt',
  hubComingSoonDesc: 'Espace réservé pour le prochain jeu multijoueur de la collection.',
  hubPlayBtn: 'Jouer',
  hubPlayersBadge2to6: '2–6 joueurs',
  hubPlayersBadgeCS: '2+ joueurs',
  durationLabel: 'Durée de la Partie',
  durationFast: 'Rapide (3 Époques)',
  durationFastDesc: '3 Époques × 3 manches • Idéal à 5–6 joueurs',
  durationClassic: 'Classique (4 Époques)',
  durationClassicDesc: '4 Époques × 3 manches • Recommandée',
  maxPlayersLabel: 'Limite de joueurs',
  timerOff: 'Désactivé',
  timerFast60: 'Rapide (60s)',
  timerNormal90: 'Normal (90s)',
  lobbyTitle: 'Salon du Village',
  waitingPlayers: (count, max) => `${count}/${max} joueurs dans le salon`,
  needTwoPlayers: 'En attente d’au moins 2 joueurs pour démarrer.',
  waitingForHost: 'En attente que l’hôte lance la partie...',
  startMatch: 'Lancer la Partie',
  epochLabel: (e, total) => `Époque ${e}/${total}`,
  roundLabel: (r) => `Manche ${r}/3`,
  yourTurn: 'À vous ! Touchez un dé',
  waitingForTurn: (name) => `Tour de ${name}...`,
  marketTitle: 'Marché Central',
  bayLabel: (n) => `Étal ${n}`,
  emptyBay: 'Vide',
  yourMapTitle: 'Votre Village Colonial',
  viewingOpponentMap: (name) => `Carte de ${name}`,
  backToMyMap: 'Retour à ma carte',
  plazaName: 'Place Centrale',
  yourDice: 'Vos Dés',
  selectDieHint: 'Touchez un dé pour voir les destinations valides',
  dieUsed: 'Utilisé',
  adjustTokens: 'Jetons (±1)',
  coins: 'Pièces',
  stockTitle: (c) => `Réserve (${c}/3)`,
  stockEmpty: 'Prenez des tuiles au Marché avec un dé',
  warehouseTitle: 'Entrepôt',
  comboBanner: 'Combo Manoir ! Touchez une tuile en réserve et bâtissez-la gratuitement sur un hexagone surligné.',
  skipCombo: 'Passer le combo',
  buyWithCoinsBtn: 'Acheter tuile (2 pièces)',
  buyWithCoinsActive: 'Touchez n’importe quel étal du Marché pour acheter (2 pièces)',
  cancel: 'Annuler',
  restForTokensBtn: 'Repos (+2 jetons ±1)',
  dispatchBtn: (g, c) => `Expédier ${c}× ${g} (+${c * 3} pts)`,
  tapBayHint: (bay) => `Touchez une tuile de l’Étal ${bay} pour la prendre`,
  tapHexHint: 'Touchez un hexagone surligné sur votre carte pour bâtir',
  buildings: {
    farm: { name: 'Ferme', short: 'Ferme', effect: '+2 pts + 1 pt par Ferme connectée dans le quartier' },
    mill: { name: 'Moulin', short: 'Moulin', effect: '+1 sac de production (café, sucre ou cacao)' },
    workshop: { name: 'Atelier', short: 'Atelier', effect: '+2 jetons d’ajustement (±1) immédiats' },
    manor: { name: 'Manoir', short: 'Manoir', effect: 'Combo ! Bâtit +1 tuile de réserve gratuitement' },
    port: { name: 'Port / Route', short: 'Port', effect: 'Livre jusqu’à 2 sacs (+3 pts/+1 pièce) et avance l’ordre' },
    chapel: { name: 'Chapelle / Mairie', short: 'Chapelle', effect: '+3 pts immédiats et +1 pièce coloniale' },
  },
  goods: {
    coffee: 'Café',
    sugar: 'Sucre',
    cocoa: 'Cacao',
  },
  districtName: (idx) => ['Nord', 'Est', 'Ouest', 'Sud-Ouest', 'Sud-Est'][idx] ?? `Quartier ${idx + 1}`,
  actionTakeMarket: (actor, bName, bay) => `${actor} a pris ${bName} à l’Étal ${bay}`,
  actionBuild: (actor, bName, pts) => `${actor} a bâti ${bName}${pts > 0 ? ` (+${pts} pts)` : ''}`,
  actionBuildCombo: (actor, bName) => `${actor} a bâti ${bName} et déclenché un COMBO !`,
  actionDistrictBonus: (actor, bName, pts) => `${actor} a bâti ${bName} et complété un quartier ! (+${pts} pts)`,
  actionDispatch: (actor, sacks, gName, pts) => `${actor} a expédié ${sacks}× ${gName} (+${pts} pts)`,
  actionRest: (actor) => `${actor} s’est reposé (+2 jetons d’ajustement)`,
  actionBuyCoins: (actor, bName, bay) => `${actor} a acheté ${bName} à l’Étal ${bay} (2 pièces)`,
  actionTimeout: (actor) => `Temps écoulé pour ${actor} (+2 jetons automatiques)`,
  matchFinished: 'Fin de Partie !',
  winnerBanner: (name, score) => `${name} gagne avec ${score} points !`,
  newMatchSameGroup: 'Nouvelle partie (même groupe)',
  scoreBuildings: 'Bâtiments',
  scoreFarmCombos: 'Combos Ferme',
  scoreDistricts: 'Quartiers complétés',
  scoreGoodsDelivered: 'Sacs livrés',
  scoreEndCoins: 'Pièces restantes',
  scoreEndGoods: 'Sacs restants',
  scoreEndLargestGroup: 'Plus grand groupe connecté',
  howToPlay: 'Comment Jouer',
  htpTabGoal: 'Objectif',
  htpTabBuildings: '6 Bâtiments',
  htpTabDice: 'Dés & Actions',
  htpTabScoring: 'Score',
  htpGoalP1: 'Dans Alameda Colonial, développez votre village sur une carte de 19 hexagones à partir de la Place Centrale.',
  htpGoalP2: 'À chaque manche, chacun lance 2 dés. Utilisez-les pour prendre des tuiles au Marché, construire sur des cases voisines et enchaîner des combos !',
  htpGoalP3: 'La carte compte 5 quartiers : compléter un quartier rapporte un bonus immédiat (8, 6, 5 ou 4 pts — plus élevé tôt !).',
  htpDiceP1: '1. Prendre au Marché : utilisez la valeur du dé pour prendre 1 tuile de l’étal 1–6 (réserve max 3).',
  htpDiceP2: '2. Bâtir : posez une tuile de réserve sur un hexagone voisin correspondant au type et au chiffre du dé.',
  htpDiceP3: '3. Expédier : vendez tous les sacs d’un même type (+3 pts et +1 pièce par sac).',
  htpDiceP4: '4. Repos : échangez n’importe quel dé contre +2 jetons d’ajustement (±1).',
  htpDiceAdjust: 'Jetons (±1) : modifient un dé de +1 ou -1 (boucle 6 ↔ 1).',
  htpDiceCoins: 'Pièces coloniales : 2 pièces achètent 1 tuile bonus dans n’importe quel étal (1× par tour).',
  htpScoreP1: 'En partie : points immédiats des Fermes (+combos), Chapelles (+3), livraisons (+3/sac) et quartiers (jusqu’à +8).',
  htpScoreP2: 'Bonus de fin : +1 pt par pièce restante, +1 pt par sac restant et +1 pt par hexagone du plus grand groupe connecté.',
  htpScoreP3: 'Les Ports/Routes améliorent aussi votre priorité dans l’ordre de tour !',
};

const MAP: Record<UILanguage, AlamedaTranslations> = { pt: PT, en: EN, fr: FR };

export function getAlamedaTranslations(lang: UILanguage): AlamedaTranslations {
  return MAP[lang] ?? PT;
}
