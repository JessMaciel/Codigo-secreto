import { generateId } from '../../../game/engine';
import { buildShuffledDeck, getCardDef, STARTER_CARD } from '../data/cards';
import type {
  HandCard,
  NebulosaActionId,
  NebulosaPlayer,
  NebulosaRoomState,
  NebulosaScoreBreakdown,
  NebulosaSettings,
  NebulosaTimerPreset,
} from '../types';

export const ACTION_ORDER: NebulosaActionId[] = ['explore', 'build', 'produce', 'sell'];
export const STATION_END_LIMIT = 8;
export const STARS_PER_PLAYER = 12;

export const NEBULOSA_PLAYER_COLORS = [
  '#38bdf8', // sky
  '#a855f7', // purple
  '#10b981', // emerald
  '#f59e0b', // amber
  '#f43f5e', // rose
];

export function getNebulosaTimerSeconds(preset: NebulosaTimerPreset): number | null {
  if (preset === 'fast') return 45;
  if (preset === 'normal') return 75;
  return null;
}

export function computeNebulosaEndsAt(
  preset: NebulosaTimerPreset,
  nowMs = Date.now(),
): string | null {
  const secs = getNebulosaTimerSeconds(preset);
  if (secs === null) return null;
  return new Date(nowMs + secs * 1000).toISOString();
}

function drawFromDeck(
  deck: string[],
  discard: string[],
  count: number,
  rng: () => number = Math.random,
): { drawn: HandCard[]; deck: string[]; discard: string[] } {
  let curDeck = [...deck];
  let curDiscard = [...discard];
  const drawn: HandCard[] = [];

  for (let i = 0; i < count; i++) {
    if (curDeck.length === 0) {
      if (curDiscard.length === 0) break;
      curDeck = [...curDiscard];
      curDiscard = [];
      for (let k = curDeck.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [curDeck[k], curDeck[j]] = [curDeck[j], curDeck[k]];
      }
    }
    const cardId = curDeck.pop();
    if (cardId) {
      drawn.push({ instanceId: generateId(), cardId });
    }
  }

  return { drawn, deck: curDeck, discard: curDiscard };
}

export function createNebulosaPlayer(
  id: string,
  name: string,
  colorIndex: number,
  isHost: boolean,
  joinedAt = new Date().toISOString(),
): NebulosaPlayer {
  return {
    id,
    name: name.trim(),
    color: NEBULOSA_PLAYER_COLORS[colorIndex % NEBULOSA_PLAYER_COLORS.length],
    isHost,
    joinedAt,
    hand: [],
    station: [],
    starTokens: 0,
    chosenAction: null,
    phaseReady: false,
    pendingExploreCards: [],
    pendingExploreKeep: 0,
    usedSellActionBonus: false,
    usedCommerceIds: [],
  };
}

export function createNebulosaRoomState(
  code: string,
  hostId: string,
  hostName: string,
  settings: NebulosaSettings,
): NebulosaRoomState {
  const now = new Date().toISOString();
  const maxPlayers = Math.min(5, Math.max(2, settings.maxPlayers || 5));
  const cleanSettings: NebulosaSettings = {
    maxPlayers,
    timerPreset: settings.timerPreset ?? 'off',
  };

  return {
    code: code.trim().toUpperCase(),
    gameType: 'estacao-nebulosa',
    status: 'lobby',
    hostId,
    settings: cleanSettings,
    players: [createNebulosaPlayer(hostId, hostName, 0, true, now)],
    round: 1,
    phase: 'choose_action',
    activeActions: [],
    deck: [],
    discard: [],
    starPool: 24,
    turnEndsAt: null,
    lastAction: null,
    version: 1,
    roundNumber: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export function addNebulosaPlayer(
  state: NebulosaRoomState,
  playerId: string,
  nickname: string,
): NebulosaRoomState {
  const existing = state.players.find((p) => p.id === playerId);
  if (existing) {
    return {
      ...state,
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, name: nickname.trim() || p.name } : p,
      ),
      updatedAt: new Date().toISOString(),
    };
  }
  if (state.status !== 'lobby') {
    throw new Error('A partida já está em andamento.');
  }
  if (state.players.length >= state.settings.maxPlayers) {
    throw new Error(`Sala cheia (máximo ${state.settings.maxPlayers} jogadores).`);
  }
  return {
    ...state,
    players: [
      ...state.players,
      createNebulosaPlayer(playerId, nickname, state.players.length, false),
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function removeNebulosaPlayer(
  state: NebulosaRoomState,
  playerId: string,
): NebulosaRoomState {
  const remaining = state.players.filter((p) => p.id !== playerId);
  if (remaining.length === 0) {
    return { ...state, players: [], updatedAt: new Date().toISOString() };
  }
  const nextHostId = state.hostId === playerId ? remaining[0].id : state.hostId;
  return {
    ...state,
    hostId: nextHostId,
    players: remaining.map((p) => ({ ...p, isHost: p.id === nextHostId })),
    updatedAt: new Date().toISOString(),
  };
}

export function startNebulosaMatch(
  state: NebulosaRoomState,
  hostId: string,
  overrideSettings?: NebulosaSettings,
  rng: () => number = Math.random,
): NebulosaRoomState {
  if (state.hostId !== hostId) {
    throw new Error('Apenas o anfitrião pode iniciar a partida.');
  }
  if (state.players.length < 2) {
    throw new Error('É necessário pelo menos 2 jogadores para começar.');
  }

  const settings = overrideSettings ?? state.settings;
  let deck = buildShuffledDeck(rng);
  let discard: string[] = [];
  const now = new Date().toISOString();

  const players: NebulosaPlayer[] = state.players.map((p, idx) => {
    const deal = drawFromDeck(deck, discard, 4, rng);
    deck = deal.deck;
    discard = deal.discard;
    return {
      ...createNebulosaPlayer(p.id, p.name, idx, p.isHost, p.joinedAt),
      color: p.color,
      hand: deal.drawn,
      station: [
        {
          instanceId: generateId(),
          cardId: STARTER_CARD.id,
          hasCargo: false,
        },
      ],
    };
  });

  return {
    ...state,
    status: 'playing',
    settings,
    players,
    round: 1,
    phase: 'choose_action',
    activeActions: [],
    deck,
    discard,
    starPool: STARS_PER_PLAYER * players.length,
    turnEndsAt: computeNebulosaEndsAt(settings.timerPreset),
    lastAction: null,
    roundNumber: state.roundNumber + 1,
    updatedAt: now,
  };
}

export function getEffectiveBuildCost(player: NebulosaPlayer, cardId: string): number {
  const def = getCardDef(cardId);
  const actionDiscount = player.chosenAction === 'build' ? 1 : 0;
  const passiveDiscount = player.station.filter(
    (s) => getCardDef(s.cardId).passive === 'build_discount',
  ).length;
  return Math.max(0, def.cost - actionDiscount - passiveDiscount);
}

export function calculatePlayerScore(player: NebulosaPlayer): NebulosaScoreBreakdown {
  let cardVp = 0;
  let greenCount = 0;
  let purpleCount = 0;
  let goldCount = 0;

  for (const s of player.station) {
    const def = getCardDef(s.cardId);
    cardVp += def.vp;
    if (def.category === 'production') greenCount++;
    else if (def.category === 'commerce') purpleCount++;
    else if (def.category === 'bonus') goldCount++;
  }

  let endBonuses = 0;
  for (const s of player.station) {
    const bonus = getCardDef(s.cardId).endGameBonus;
    if (!bonus) continue;
    if (bonus.type === 'per_green') endBonuses += greenCount * bonus.vp;
    else if (bonus.type === 'per_purple') endBonuses += purpleCount * bonus.vp;
    else if (bonus.type === 'per_gold') endBonuses += goldCount * bonus.vp;
    else if (bonus.type === 'all_3_types') {
      if (greenCount > 0 && purpleCount > 0 && goldCount > 0) {
        endBonuses += bonus.vp;
      }
    } else if (bonus.type === 'per_2_cards') {
      endBonuses += Math.floor(player.station.length / 2) * bonus.vp;
    }
  }

  return {
    cardVp,
    starTokens: player.starTokens,
    endBonuses,
    total: cardVp + player.starTokens + endBonuses,
  };
}

function finishRoundOrMatch(
  state: NebulosaRoomState,
  nowMs = Date.now(),
): NebulosaRoomState {
  const someoneReached8 = state.players.some((p) => p.station.length >= STATION_END_LIMIT);
  const starsDepleted = state.starPool <= 0;

  if (someoneReached8 || starsDepleted) {
    const scoredPlayers = state.players.map((p) => ({
      ...p,
      scoreBreakdown: calculatePlayerScore(p),
      phaseReady: false,
      chosenAction: null,
      pendingExploreCards: [],
      pendingExploreKeep: 0,
    }));

    return {
      ...state,
      status: 'finished',
      players: scoredPlayers,
      turnEndsAt: null,
      updatedAt: new Date(nowMs).toISOString(),
    };
  }

  return {
    ...state,
    round: state.round + 1,
    phase: 'choose_action',
    activeActions: [],
    turnEndsAt: computeNebulosaEndsAt(state.settings.timerPreset, nowMs),
    players: state.players.map((p) => ({
      ...p,
      chosenAction: null,
      phaseReady: false,
      pendingExploreCards: [],
      pendingExploreKeep: 0,
      usedSellActionBonus: false,
      usedCommerceIds: [],
    })),
    updatedAt: new Date(nowMs).toISOString(),
  };
}

function enterPhase(
  state: NebulosaRoomState,
  nextAction: NebulosaActionId,
  rng: () => number = Math.random,
  nowMs = Date.now(),
): NebulosaRoomState {
  const now = new Date(nowMs).toISOString();

  if (nextAction === 'explore') {
    let deck = [...state.deck];
    let discard = [...state.discard];

    const players = state.players.map((p) => {
      const choseExplore = p.chosenAction === 'explore';
      const passiveExtra = p.station.filter(
        (s) => getCardDef(s.cardId).passive === 'explore_extra_draw',
      ).length;
      const drawCount = (choseExplore ? 3 : 2) + passiveExtra;
      const keepCount = choseExplore ? 2 : 1;
      const deal = drawFromDeck(deck, discard, drawCount, rng);
      deck = deal.deck;
      discard = deal.discard;

      return {
        ...p,
        phaseReady: deal.drawn.length === 0,
        pendingExploreCards: deal.drawn,
        pendingExploreKeep: Math.min(keepCount, deal.drawn.length),
      };
    });

    const nextState: NebulosaRoomState = {
      ...state,
      phase: 'explore',
      deck,
      discard,
      players,
      turnEndsAt: computeNebulosaEndsAt(state.settings.timerPreset, nowMs),
      updatedAt: now,
    };
    return advanceIfAllReady(nextState, rng, nowMs);
  }

  if (nextAction === 'build') {
    return {
      ...state,
      phase: 'build',
      players: state.players.map((p) => ({
        ...p,
        phaseReady: p.hand.length === 0,
      })),
      turnEndsAt: computeNebulosaEndsAt(state.settings.timerPreset, nowMs),
      updatedAt: now,
    };
  }

  if (nextAction === 'produce') {
    // Fase Produzir resolve automaticamente para todos os jogadores!
    let deck = [...state.deck];
    let discard = [...state.discard];
    let totalBonusCards = 0;

    const players = state.players.map((p) => {
      const nextStation = p.station.map((s) => {
        const def = getCardDef(s.cardId);
        if (def.category === 'production' && !s.hasCargo) {
          return { ...s, hasCargo: true };
        }
        return s;
      });

      const bonusDraw =
        (p.chosenAction === 'produce' ? 1 : 0) +
        p.station.filter((s) => getCardDef(s.cardId).passive === 'produce_extra_card').length;

      let nextHand = p.hand;
      if (bonusDraw > 0) {
        const deal = drawFromDeck(deck, discard, bonusDraw, rng);
        deck = deal.deck;
        discard = deal.discard;
        nextHand = [...p.hand, ...deal.drawn];
        totalBonusCards += deal.drawn.length;
      }

      return {
        ...p,
        station: nextStation,
        hand: nextHand,
        phaseReady: true,
      };
    });

    const producedState: NebulosaRoomState = {
      ...state,
      phase: 'produce',
      deck,
      discard,
      players,
      lastAction: {
        id: generateId(),
        type: 'produce_done',
        cardsDrawn: totalBonusCards,
        createdAt: now,
      },
      updatedAt: now,
    };

    return advanceToNextActionOrEndRound(producedState, 'produce', rng, nowMs);
  }

  // Fase 'sell'
  const players = state.players.map((p) => {
    const hasCargo = p.station.some((s) => s.hasCargo);
    return {
      ...p,
      phaseReady: !hasCargo,
      usedSellActionBonus: false,
      usedCommerceIds: [],
    };
  });

  const sellState: NebulosaRoomState = {
    ...state,
    phase: 'sell',
    players,
    turnEndsAt: computeNebulosaEndsAt(state.settings.timerPreset, nowMs),
    updatedAt: now,
  };

  return advanceIfAllReady(sellState, rng, nowMs);
}

function advanceToNextActionOrEndRound(
  state: NebulosaRoomState,
  currentAction: NebulosaActionId,
  rng: () => number = Math.random,
  nowMs = Date.now(),
): NebulosaRoomState {
  const curIdx = state.activeActions.indexOf(currentAction);
  const nextAction = state.activeActions[curIdx + 1];
  if (nextAction) {
    return enterPhase(state, nextAction, rng, nowMs);
  }
  return finishRoundOrMatch(state, nowMs);
}

function advanceIfAllReady(
  state: NebulosaRoomState,
  rng: () => number = Math.random,
  nowMs = Date.now(),
): NebulosaRoomState {
  if (state.status !== 'playing' || state.phase === 'choose_action') return state;
  if (!state.players.every((p) => p.phaseReady)) return state;
  return advanceToNextActionOrEndRound(state, state.phase, rng, nowMs);
}

/**
 * Escolha simultânea e secreta de ação da rodada.
 */
export function chooseRoundAction(
  state: NebulosaRoomState,
  playerId: string,
  action: NebulosaActionId,
  rng: () => number = Math.random,
  nowMs = Date.now(),
): NebulosaRoomState {
  if (state.status !== 'playing' || state.phase !== 'choose_action') {
    throw new Error('Não estamos na fase de escolha de ação.');
  }

  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, chosenAction: action, phaseReady: true } : p,
  );

  const allChosen = players.every((p) => p.chosenAction !== null);
  const now = new Date(nowMs).toISOString();

  if (!allChosen) {
    return { ...state, players, updatedAt: now };
  }

  const chosenSet = new Set<NebulosaActionId>(
    players.map((p) => p.chosenAction!).filter(Boolean),
  );
  const activeActions = ACTION_ORDER.filter((a) => chosenSet.has(a));

  const revealedState: NebulosaRoomState = {
    ...state,
    players,
    activeActions,
    lastAction: {
      id: generateId(),
      type: 'phases_revealed',
      actions: activeActions,
      createdAt: now,
    },
    updatedAt: now,
  };

  return enterPhase(revealedState, activeActions[0], rng, nowMs);
}

/**
 * Confirma as cartas escolhidas na fase Explorar.
 */
export function confirmExploreSelection(
  state: NebulosaRoomState,
  playerId: string,
  keepInstanceIds: string[],
  rng: () => number = Math.random,
): NebulosaRoomState {
  if (state.status !== 'playing' || state.phase !== 'explore') {
    throw new Error('Não estamos na fase Explorar.');
  }
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.phaseReady) return state;

  const uniqueKeep = Array.from(new Set(keepInstanceIds));
  if (uniqueKeep.length !== player.pendingExploreKeep) {
    throw new Error(`Escolha exatamente ${player.pendingExploreKeep} carta(s) para ficar.`);
  }

  const keepSet = new Set(uniqueKeep);
  const kept: HandCard[] = [];
  const discardedIds: string[] = [];

  for (const c of player.pendingExploreCards) {
    if (keepSet.has(c.instanceId)) kept.push(c);
    else discardedIds.push(c.cardId);
  }

  if (kept.length !== player.pendingExploreKeep) {
    throw new Error('Seleção de cartas inválida.');
  }

  const now = new Date().toISOString();
  const nextState: NebulosaRoomState = {
    ...state,
    discard: [...state.discard, ...discardedIds],
    players: state.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            hand: [...p.hand, ...kept],
            pendingExploreCards: [],
            pendingExploreKeep: 0,
            phaseReady: true,
          }
        : p,
    ),
    lastAction: {
      id: generateId(),
      type: 'explore_done',
      actorName: player.name,
      cardsDrawn: kept.length,
      createdAt: now,
    },
    updatedAt: now,
  };

  return advanceIfAllReady(nextState, rng);
}

/**
 * Constrói 1 carta da mão pagando o custo em cartas descartadas da mão.
 */
export function confirmBuildCard(
  state: NebulosaRoomState,
  playerId: string,
  buildInstanceId: string,
  discardInstanceIds: string[],
  rng: () => number = Math.random,
): NebulosaRoomState {
  if (state.status !== 'playing' || state.phase !== 'build') {
    throw new Error('Não estamos na fase Construir.');
  }
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.phaseReady) return state;

  const target = player.hand.find((c) => c.instanceId === buildInstanceId);
  if (!target) throw new Error('Carta não encontrada na sua mão.');

  const effectiveCost = getEffectiveBuildCost(player, target.cardId);
  const uniqueDiscards = Array.from(new Set(discardInstanceIds)).filter(
    (id) => id !== buildInstanceId,
  );

  if (uniqueDiscards.length !== effectiveCost) {
    throw new Error(`Selecione exatamente ${effectiveCost} carta(s) para descartar como pagamento.`);
  }

  const discardSet = new Set(uniqueDiscards);
  const discardedCardIds: string[] = [];
  const nextHand: HandCard[] = [];

  for (const c of player.hand) {
    if (c.instanceId === buildInstanceId) continue;
    if (discardSet.has(c.instanceId)) {
      discardedCardIds.push(c.cardId);
    } else {
      nextHand.push(c);
    }
  }

  if (discardedCardIds.length !== effectiveCost) {
    throw new Error('Cartas de pagamento inválidas.');
  }

  const now = new Date().toISOString();
  const nextState: NebulosaRoomState = {
    ...state,
    discard: [...state.discard, ...discardedCardIds],
    players: state.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            hand: nextHand,
            station: [
              ...p.station,
              { instanceId: target.instanceId, cardId: target.cardId, hasCargo: false },
            ],
            phaseReady: true,
          }
        : p,
    ),
    lastAction: {
      id: generateId(),
      type: 'build_done',
      actorName: player.name,
      cardId: target.cardId,
      createdAt: now,
    },
    updatedAt: now,
  };

  return advanceIfAllReady(nextState, rng);
}

/**
 * Executa uma venda usando uma carta de Comércio (ou o Módulo Inicial) na fase Vender.
 */
export function executeSellWithCard(
  state: NebulosaRoomState,
  playerId: string,
  commerceInstanceId: string,
  rng: () => number = Math.random,
): NebulosaRoomState {
  if (state.status !== 'playing' || state.phase !== 'sell') {
    throw new Error('Não estamos na fase Vender.');
  }
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.phaseReady) return state;

  const commerceCard = player.station.find((s) => s.instanceId === commerceInstanceId);
  if (!commerceCard) throw new Error('Carta de comércio não encontrada.');
  const def = getCardDef(commerceCard.cardId);
  if (!def.sellRule) throw new Error('Esta carta não realiza vendas.');
  if (player.usedCommerceIds.includes(commerceInstanceId)) {
    throw new Error('Esta carta de comércio já foi usada nesta rodada.');
  }

  const cargoHolders = player.station.filter((s) => s.hasCargo);
  if (cargoHolders.length < def.sellRule.cargoCost) {
    throw new Error(`Você precisa de pelo menos ${def.sellRule.cargoCost} carga(s).`);
  }

  // Consome N cargas da estação
  let toConsume = def.sellRule.cargoCost;
  const nextStation = player.station.map((s) => {
    if (s.hasCargo && toConsume > 0) {
      toConsume--;
      return { ...s, hasCargo: false };
    }
    return s;
  });

  // Bônus de quem escolheu Vender (+1 estrela na 1ª venda) + passivo Bússola Estelar
  const actionBonus = player.chosenAction === 'sell' && !player.usedSellActionBonus ? 1 : 0;
  const passiveBonus = !player.usedSellActionBonus
    ? player.station.filter((s) => getCardDef(s.cardId).passive === 'sell_extra_vp').length
    : 0;

  const totalStars = def.sellRule.vpGain + actionBonus + passiveBonus;
  const nextStarPool = Math.max(0, state.starPool - totalStars);

  let deck = [...state.deck];
  let discard = [...state.discard];
  let nextHand = player.hand;
  let cardsDrawn = 0;
  if (def.sellRule.cardDraw > 0) {
    const deal = drawFromDeck(deck, discard, def.sellRule.cardDraw, rng);
    deck = deal.deck;
    discard = deal.discard;
    nextHand = [...player.hand, ...deal.drawn];
    cardsDrawn = deal.drawn.length;
  }

  const remainingCargo = nextStation.some((s) => s.hasCargo);
  const now = new Date().toISOString();

  const nextState: NebulosaRoomState = {
    ...state,
    deck,
    discard,
    starPool: nextStarPool,
    players: state.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            station: nextStation,
            hand: nextHand,
            starTokens: p.starTokens + totalStars,
            usedSellActionBonus: true,
            usedCommerceIds: [...p.usedCommerceIds, commerceInstanceId],
            phaseReady: !remainingCargo,
          }
        : p,
    ),
    lastAction: {
      id: generateId(),
      type: 'sell_done',
      actorName: player.name,
      cardId: commerceCard.cardId,
      starsGained: totalStars,
      cardsDrawn,
      createdAt: now,
    },
    updatedAt: now,
  };

  return advanceIfAllReady(nextState, rng);
}

/**
 * Pula / conclui a fase atual (Build ou Sell).
 */
export function skipOrFinishPhase(
  state: NebulosaRoomState,
  playerId: string,
  rng: () => number = Math.random,
): NebulosaRoomState {
  if (state.status !== 'playing' || (state.phase !== 'build' && state.phase !== 'sell')) {
    return state;
  }
  const nextState: NebulosaRoomState = {
    ...state,
    players: state.players.map((p) => (p.id === playerId ? { ...p, phaseReady: true } : p)),
    updatedAt: new Date().toISOString(),
  };
  return advanceIfAllReady(nextState, rng);
}

/**
 * Timeout idempotente: completa automaticamente quem ainda não confirmou na fase atual.
 */
export function applyNebulosaTimeout(
  state: NebulosaRoomState,
  expectedTurnEndsAt: string,
  nowMs = Date.now(),
  rng: () => number = Math.random,
): NebulosaRoomState {
  if (state.status !== 'playing') return state;
  if (!state.turnEndsAt || state.turnEndsAt !== expectedTurnEndsAt) return state;
  const endsMs = Date.parse(state.turnEndsAt);
  if (Number.isNaN(endsMs) || nowMs < endsMs) return state;

  let cur = state;
  if (cur.phase === 'choose_action') {
    for (const p of cur.players) {
      if (!p.chosenAction) {
        cur = chooseRoundAction(cur, p.id, 'explore', rng, nowMs);
      }
    }
    return cur;
  }

  if (cur.phase === 'explore') {
    for (const p of cur.players) {
      if (!p.phaseReady) {
        const autoKeep = p.pendingExploreCards
          .slice(0, p.pendingExploreKeep)
          .map((c) => c.instanceId);
        cur = confirmExploreSelection(cur, p.id, autoKeep, rng);
      }
    }
    return cur;
  }

  if (cur.phase === 'build' || cur.phase === 'sell') {
    for (const p of cur.players) {
      if (!p.phaseReady) {
        cur = skipOrFinishPhase(cur, p.id, rng);
      }
    }
    return cur;
  }

  return cur;
}

export function getRankedNebulosaPlayers(state: NebulosaRoomState): NebulosaPlayer[] {
  return [...state.players].sort((a, b) => {
    const sa = a.scoreBreakdown?.total ?? calculatePlayerScore(a).total;
    const sb = b.scoreBreakdown?.total ?? calculatePlayerScore(b).total;
    if (sb !== sa) return sb - sa;
    return b.station.length - a.station.length;
  });
}
