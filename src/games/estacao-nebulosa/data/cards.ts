import type { CardDefinition } from '../types';

/**
 * 30 modelos originais de cartas para Estação Nebulosa (~72 cartas no baralho com cópias).
 * Zero simbologia críptica: apenas Custo, Estrelas (VP), Cor/Tipo, 1 Emoji grande e 1 frase curta (PT/EN/FR).
 */
export const STARTER_CARD: CardDefinition = {
  id: 'starter_hub',
  category: 'production',
  icon: '🛰️',
  cost: 0,
  vp: 1,
  copies: 0,
  starter: true,
  title: { pt: 'Módulo Inicial', en: 'Starter Module', fr: 'Module Initial' },
  desc: {
    pt: 'Produz 1 carga em Produzir. Também permite vender 1 carga por +1 ⭐.',
    en: 'Produces 1 cargo in Produce. Also lets you sell 1 cargo for +1 ⭐.',
    fr: 'Produit 1 cargaison en Produire. Permet aussi de vendre 1 cargaison pour +1 ⭐.',
  },
  sellRule: { cargoCost: 1, vpGain: 1, cardDraw: 0 },
};

export const DECK_CARD_MODELS: CardDefinition[] = [
  // ===== 10 CARTAS DE PRODUÇÃO (VERDE) =====
  {
    id: 'prod_solar',
    category: 'production',
    icon: '☀️',
    cost: 0,
    vp: 0,
    copies: 3,
    title: { pt: 'Coletor Solar', en: 'Solar Collector', fr: 'Capteur Solaire' },
    desc: {
      pt: 'Gera 1 carga gratuita na fase Produzir.',
      en: 'Generates 1 free cargo in Produce phase.',
      fr: 'Génère 1 cargaison gratuite en phase Produire.',
    },
  },
  {
    id: 'prod_greenhouse',
    category: 'production',
    icon: '🌱',
    cost: 1,
    vp: 1,
    copies: 3,
    title: { pt: 'Estufa Orbital', en: 'Orbital Greenhouse', fr: 'Serre Orbitale' },
    desc: {
      pt: 'Gera 1 carga na fase Produzir.',
      en: 'Generates 1 cargo in Produce phase.',
      fr: 'Génère 1 cargaison en phase Produire.',
    },
  },
  {
    id: 'prod_crystal',
    category: 'production',
    icon: '💎',
    cost: 1,
    vp: 1,
    copies: 3,
    title: { pt: 'Mina de Cristal', en: 'Crystal Mine', fr: 'Mine de Cristal' },
    desc: {
      pt: 'Gera 1 carga na fase Produzir.',
      en: 'Generates 1 cargo in Produce phase.',
      fr: 'Génère 1 cargaison en phase Produire.',
    },
  },
  {
    id: 'prod_aquarium',
    category: 'production',
    icon: '🐠',
    cost: 1,
    vp: 1,
    copies: 3,
    title: { pt: 'Aquário Espacial', en: 'Space Aquarium', fr: 'Aquarium Spatial' },
    desc: {
      pt: 'Gera 1 carga na fase Produzir.',
      en: 'Generates 1 cargo in Produce phase.',
      fr: 'Génère 1 cargaison en phase Produire.',
    },
  },
  {
    id: 'prod_ice',
    category: 'production',
    icon: '🧊',
    cost: 1,
    vp: 1,
    copies: 3,
    title: { pt: 'Refinaria de Gelo', en: 'Ice Refinery', fr: 'Raffinerie de Glace' },
    desc: {
      pt: 'Gera 1 carga na fase Produzir.',
      en: 'Generates 1 cargo in Produce phase.',
      fr: 'Génère 1 cargaison en phase Produire.',
    },
  },
  {
    id: 'prod_plasma',
    category: 'production',
    icon: '⚡',
    cost: 2,
    vp: 2,
    copies: 3,
    title: { pt: 'Reator de Plasma', en: 'Plasma Reactor', fr: 'Réacteur Plasma' },
    desc: {
      pt: 'Gera 1 carga em Produzir e vale 2 ⭐.',
      en: 'Generates 1 cargo in Produce and worth 2 ⭐.',
      fr: 'Génère 1 cargaison en Produire et vaut 2 ⭐.',
    },
  },
  {
    id: 'prod_asteroid',
    category: 'production',
    icon: '☄️',
    cost: 2,
    vp: 2,
    copies: 2,
    title: { pt: 'Sonda de Asteroide', en: 'Asteroid Probe', fr: 'Sonde Astéroïde' },
    desc: {
      pt: 'Gera 1 carga em Produzir e vale 2 ⭐.',
      en: 'Generates 1 cargo in Produce and worth 2 ⭐.',
      fr: 'Génère 1 cargaison en Produire et vaut 2 ⭐.',
    },
  },
  {
    id: 'prod_botanic',
    category: 'production',
    icon: '🌿',
    cost: 2,
    vp: 2,
    copies: 2,
    title: { pt: 'Cúpula Botânica', en: 'Botanic Dome', fr: 'Dôme Botanique' },
    desc: {
      pt: 'Gera 1 carga em Produzir e vale 2 ⭐.',
      en: 'Generates 1 cargo in Produce and worth 2 ⭐.',
      fr: 'Génère 1 cargaison en Produire et vaut 2 ⭐.',
    },
  },
  {
    id: 'prod_helium',
    category: 'production',
    icon: '🎈',
    cost: 3,
    vp: 3,
    copies: 2,
    title: { pt: 'Extrator de Hélio', en: 'Helium Harvester', fr: 'Extracteur Hélium' },
    desc: {
      pt: 'Gera 1 carga em Produzir e vale 3 ⭐.',
      en: 'Generates 1 cargo in Produce and worth 3 ⭐.',
      fr: 'Génère 1 cargaison en Produire et vaut 3 ⭐.',
    },
  },
  {
    id: 'prod_nebula_core',
    category: 'production',
    icon: '🌌',
    cost: 4,
    vp: 4,
    copies: 2,
    title: { pt: 'Núcleo da Nebulosa', en: 'Nebula Core', fr: 'Cœur de Nébuleuse' },
    desc: {
      pt: 'Gera 1 carga em Produzir e vale 4 ⭐.',
      en: 'Generates 1 cargo in Produce and worth 4 ⭐.',
      fr: 'Génère 1 cargaison en Produire et vaut 4 ⭐.',
    },
  },

  // ===== 10 CARTAS DE COMÉRCIO (ROXO) =====
  {
    id: 'comm_dock',
    category: 'commerce',
    icon: '🚀',
    cost: 1,
    vp: 1,
    copies: 3,
    title: { pt: 'Doca de Carga', en: 'Cargo Dock', fr: 'Quai Cargo' },
    desc: {
      pt: 'Em Vender: troque 1 carga por +2 ⭐.',
      en: 'In Sell: trade 1 cargo for +2 ⭐.',
      fr: 'En Vendre : échangez 1 cargaison contre +2 ⭐.',
    },
    sellRule: { cargoCost: 1, vpGain: 2, cardDraw: 0 },
  },
  {
    id: 'comm_lab',
    category: 'commerce',
    icon: '🧪',
    cost: 1,
    vp: 1,
    copies: 3,
    title: { pt: 'Laboratório', en: 'Science Lab', fr: 'Laboratoire' },
    desc: {
      pt: 'Em Vender: troque 1 carga por +1 ⭐ e +2 cartas.',
      en: 'In Sell: trade 1 cargo for +1 ⭐ and +2 cards.',
      fr: 'En Vendre : échangez 1 cargaison contre +1 ⭐ et +2 cartes.',
    },
    sellRule: { cargoCost: 1, vpGain: 1, cardDraw: 2 },
  },
  {
    id: 'comm_courier',
    category: 'commerce',
    icon: '📦',
    cost: 1,
    vp: 1,
    copies: 3,
    title: { pt: 'Correio Estelar', en: 'Star Courier', fr: 'Courrier Stellaire' },
    desc: {
      pt: 'Em Vender: troque 1 carga por +1 ⭐ e +1 carta.',
      en: 'In Sell: trade 1 cargo for +1 ⭐ and +1 card.',
      fr: 'En Vendre : échangez 1 cargaison contre +1 ⭐ et +1 carte.',
    },
    sellRule: { cargoCost: 1, vpGain: 1, cardDraw: 1 },
  },
  {
    id: 'comm_bazaar',
    category: 'commerce',
    icon: '🛸',
    cost: 2,
    vp: 1,
    copies: 3,
    title: { pt: 'Bazar Orbital', en: 'Orbital Bazaar', fr: 'Bazar Orbital' },
    desc: {
      pt: 'Em Vender: troque 1 carga por +2 ⭐ e +1 carta.',
      en: 'In Sell: trade 1 cargo for +2 ⭐ and +1 card.',
      fr: 'En Vendre : échangez 1 cargaison contre +2 ⭐ et +1 carte.',
    },
    sellRule: { cargoCost: 1, vpGain: 2, cardDraw: 1 },
  },
  {
    id: 'comm_market',
    category: 'commerce',
    icon: '🏪',
    cost: 2,
    vp: 2,
    copies: 3,
    title: { pt: 'Mercado Galáctico', en: 'Galactic Market', fr: 'Marché Galactique' },
    desc: {
      pt: 'Em Vender: troque 2 cargas por +4 ⭐ e +1 carta.',
      en: 'In Sell: trade 2 cargo for +4 ⭐ and +1 card.',
      fr: 'En Vendre : échangez 2 cargaisons contre +4 ⭐ et +1 carte.',
    },
    sellRule: { cargoCost: 2, vpGain: 4, cardDraw: 1 },
  },
  {
    id: 'comm_exchange',
    category: 'commerce',
    icon: '💱',
    cost: 2,
    vp: 1,
    copies: 2,
    title: { pt: 'Bolsa Cósmica', en: 'Cosmic Exchange', fr: 'Bourse Cosmique' },
    desc: {
      pt: 'Em Vender: troque 2 cargas por +3 ⭐ e +2 cartas.',
      en: 'In Sell: trade 2 cargo for +3 ⭐ and +2 cards.',
      fr: 'En Vendre : échangez 2 cargaisons contre +3 ⭐ et +2 cartes.',
    },
    sellRule: { cargoCost: 2, vpGain: 3, cardDraw: 2 },
  },
  {
    id: 'comm_freighter',
    category: 'commerce',
    icon: '🚢',
    cost: 3,
    vp: 2,
    copies: 2,
    title: { pt: 'Cargueiro Pesado', en: 'Heavy Freighter', fr: 'Cargo Lourd' },
    desc: {
      pt: 'Em Vender: troque 2 cargas por +5 ⭐.',
      en: 'In Sell: trade 2 cargo for +5 ⭐.',
      fr: 'En Vendre : échangez 2 cargaisons contre +5 ⭐.',
    },
    sellRule: { cargoCost: 2, vpGain: 5, cardDraw: 0 },
  },
  {
    id: 'comm_embassy',
    category: 'commerce',
    icon: '🏛️',
    cost: 3,
    vp: 3,
    copies: 2,
    title: { pt: 'Embaixada Estelar', en: 'Star Embassy', fr: 'Ambassade Stellaire' },
    desc: {
      pt: 'Em Vender: troque 1 carga por +3 ⭐.',
      en: 'In Sell: trade 1 cargo for +3 ⭐.',
      fr: 'En Vendre : échangez 1 cargaison contre +3 ⭐.',
    },
    sellRule: { cargoCost: 1, vpGain: 3, cardDraw: 0 },
  },
  {
    id: 'comm_syndicate',
    category: 'commerce',
    icon: '🌠',
    cost: 4,
    vp: 3,
    copies: 2,
    title: { pt: 'Frota Mercante', en: 'Merchant Fleet', fr: 'Flotte Marchande' },
    desc: {
      pt: 'Em Vender: troque 3 cargas por +7 ⭐ e +1 carta.',
      en: 'In Sell: trade 3 cargo for +7 ⭐ and +1 card.',
      fr: 'En Vendre : échangez 3 cargaisons contre +7 ⭐ et +1 carte.',
    },
    sellRule: { cargoCost: 3, vpGain: 7, cardDraw: 1 },
  },
  {
    id: 'comm_archive',
    category: 'commerce',
    icon: '📡',
    cost: 2,
    vp: 2,
    copies: 2,
    title: { pt: 'Antena Comercial', en: 'Trade Relay', fr: 'Relais Commercial' },
    desc: {
      pt: 'Em Vender: troque 1 carga por +3 cartas.',
      en: 'In Sell: trade 1 cargo for +3 cards.',
      fr: 'En Vendre : échangez 1 cargaison contre +3 cartes.',
    },
    sellRule: { cargoCost: 1, vpGain: 0, cardDraw: 3 },
  },

  // ===== 9 CARTAS DE EFEITO / BÔNUS (DOURADO / AZUL) =====
  {
    id: 'bonus_robots',
    category: 'bonus',
    icon: '🤖',
    cost: 2,
    vp: 1,
    copies: 3,
    title: { pt: 'Robôs Construtores', en: 'Builder Bots', fr: 'Robots Bâtisseurs' },
    desc: {
      pt: 'Passivo: desconto de -1 carta ao Construir (mínimo 0).',
      en: 'Passive: -1 card discount when Building (min 0).',
      fr: 'Passif : réduction de -1 carte en Construisant (min 0).',
    },
    passive: 'build_discount',
  },
  {
    id: 'bonus_telescope',
    category: 'bonus',
    icon: '🔭',
    cost: 2,
    vp: 1,
    copies: 3,
    title: { pt: 'Telescópio Profundo', en: 'Deep Telescope', fr: 'Télescope Profond' },
    desc: {
      pt: 'Passivo: compre +1 carta extra para escolher em Explorar.',
      en: 'Passive: draw +1 extra card to choose from in Explore.',
      fr: 'Passif : piochez +1 carte supplémentaire en Explorer.',
    },
    passive: 'explore_extra_draw',
  },
  {
    id: 'bonus_battery',
    category: 'bonus',
    icon: '🔋',
    cost: 2,
    vp: 1,
    copies: 2,
    title: { pt: 'Bateria Quântica', en: 'Quantum Battery', fr: 'Batterie Quantique' },
    desc: {
      pt: 'Passivo: compre +1 carta sempre que ocorrer a fase Produzir.',
      en: 'Passive: draw +1 card whenever the Produce phase occurs.',
      fr: 'Passif : piochez +1 carte à chaque phase Produire.',
    },
    passive: 'produce_extra_card',
  },
  {
    id: 'bonus_radar',
    category: 'bonus',
    icon: '🧭',
    cost: 2,
    vp: 2,
    copies: 2,
    title: { pt: 'Bússola Estelar', en: 'Star Compass', fr: 'Boussole Stellaire' },
    desc: {
      pt: 'Passivo: ganhe +1 ⭐ extra ao vender na fase Vender.',
      en: 'Passive: gain +1 extra ⭐ when selling in Sell phase.',
      fr: 'Passif : gagnez +1 ⭐ bonus en vendant en phase Vendre.',
    },
    passive: 'sell_extra_vp',
  },
  {
    id: 'bonus_green_guild',
    category: 'bonus',
    icon: '🏆',
    cost: 4,
    vp: 2,
    copies: 2,
    title: { pt: 'Guilda da Produção', en: 'Production Guild', fr: 'Guilde de Production' },
    desc: {
      pt: 'Fim de jogo: +2 ⭐ por cada carta Verde na sua estação.',
      en: 'End game: +2 ⭐ for each Green card in your station.',
      fr: 'Fin de partie : +2 ⭐ par carte Verte dans votre station.',
    },
    endGameBonus: { type: 'per_green', vp: 2 },
  },
  {
    id: 'bonus_purple_guild',
    category: 'bonus',
    icon: '👑',
    cost: 4,
    vp: 2,
    copies: 2,
    title: { pt: 'Liga dos Mercadores', en: 'Merchant League', fr: 'Ligue Marchande' },
    desc: {
      pt: 'Fim de jogo: +2 ⭐ por cada carta Roxa na sua estação.',
      en: 'End game: +2 ⭐ for each Purple card in your station.',
      fr: 'Fin de partie : +2 ⭐ par carte Violette dans votre station.',
    },
    endGameBonus: { type: 'per_purple', vp: 2 },
  },
  {
    id: 'bonus_gold_academy',
    category: 'bonus',
    icon: '🌟',
    cost: 4,
    vp: 2,
    copies: 2,
    title: { pt: 'Academia Galáctica', en: 'Galactic Academy', fr: 'Académie Galactique' },
    desc: {
      pt: 'Fim de jogo: +2 ⭐ por cada carta Dourada na sua estação.',
      en: 'End game: +2 ⭐ for each Gold card in your station.',
      fr: 'Fin de partie : +2 ⭐ par carte Dorée dans votre station.',
    },
    endGameBonus: { type: 'per_gold', vp: 2 },
  },
  {
    id: 'bonus_harmony',
    category: 'bonus',
    icon: '✨',
    cost: 3,
    vp: 2,
    copies: 3,
    title: { pt: 'Estação Harmônica', en: 'Harmonic Station', fr: 'Station Harmonique' },
    desc: {
      pt: 'Fim de jogo: +3 ⭐ se tiver os 3 tipos de carta (Verde, Roxo e Dourado).',
      en: 'End game: +3 ⭐ if you have all 3 card types (Green, Purple & Gold).',
      fr: 'Fin de partie : +3 ⭐ si vous avez les 3 types (Vert, Violet et Doré).',
    },
    endGameBonus: { type: 'all_3_types', vp: 3 },
  },
  {
    id: 'bonus_monument',
    category: 'bonus',
    icon: '🪐',
    cost: 5,
    vp: 5,
    copies: 2,
    title: { pt: 'Cidadela da Nebulosa', en: 'Nebula Citadel', fr: 'Citadelle Nébuleuse' },
    desc: {
      pt: 'Fim de jogo: +1 ⭐ extra para cada 2 cartas construídas na estação.',
      en: 'End game: +1 extra ⭐ for every 2 built cards in your station.',
      fr: 'Fin de partie : +1 ⭐ bonus pour chaque 2 cartes bâties.',
    },
    endGameBonus: { type: 'per_2_cards', vp: 1 },
  },
];

export const ALL_CARDS_BY_ID: Record<string, CardDefinition> = {
  [STARTER_CARD.id]: STARTER_CARD,
  ...Object.fromEntries(DECK_CARD_MODELS.map((c) => [c.id, c])),
};

export function getCardDef(cardId: string): CardDefinition {
  return ALL_CARDS_BY_ID[cardId] ?? STARTER_CARD;
}

export function buildShuffledDeck(rng: () => number = Math.random): string[] {
  const deck: string[] = [];
  for (const model of DECK_CARD_MODELS) {
    for (let i = 0; i < model.copies; i++) {
      deck.push(model.id);
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
