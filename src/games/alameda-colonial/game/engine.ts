import { generateId } from '../../../game/engine';
import type {
  AlamedaActionEvent,
  AlamedaPlayer,
  AlamedaRoomState,
  AlamedaSettings,
  AlamedaTimerPreset,
  BuildingType,
  GoodsType,
} from '../types';
import {
  CENTER_HEX_ID,
  countConnectedSameTypeInDistrict,
  getDistrictCells,
  getHexCell,
  getLargestConnectedBuiltGroup,
  HEX_CELLS,
  isHexAdjacentToBuilt,
  isHexBuilt,
} from './hexMap';

export const ALL_BUILDING_TYPES: BuildingType[] = [
  'farm',
  'mill',
  'workshop',
  'manor',
  'port',
  'chapel',
];

export const ALL_GOODS_TYPES: GoodsType[] = ['coffee', 'sugar', 'cocoa'];

export const PLAYER_COLORS = [
  '#f59e0b', // amber
  '#0ea5e9', // sky
  '#10b981', // emerald
  '#f43f5e', // rose
  '#a855f7', // purple
  '#ec4899', // pink
];

export const MAX_STOCK_SIZE = 3;
export const ROUNDS_PER_EPOCH = 3;
export const COINS_FOR_BONUS_TILE = 2;

export function getDistrictCompletionBonus(epoch: number): number {
  if (epoch <= 1) return 8;
  if (epoch === 2) return 6;
  if (epoch === 3) return 5;
  return 4;
}

export function getAlamedaTimerSeconds(preset: AlamedaTimerPreset): number | null {
  if (preset === 'fast') return 60;
  if (preset === 'normal') return 90;
  return null;
}

export function computeAlamedaTurnEndsAt(
  preset: AlamedaTimerPreset,
  nowMs = Date.now(),
): string | null {
  const secs = getAlamedaTimerSeconds(preset);
  if (secs === null) return null;
  return new Date(nowMs + secs * 1000).toISOString();
}

export function rollDie(rng: () => number = Math.random): number {
  return Math.floor(rng() * 6) + 1;
}

export function rollTwoDice(rng: () => number = Math.random): [number, number] {
  return [rollDie(rng), rollDie(rng)];
}

export function generateMarketForEpoch(
  playerCount: number,
  rng: () => number = Math.random,
): Record<string, BuildingType[]> {
  const tilesPerBay = playerCount >= 4 ? 3 : 2;
  const totalNeeded = 6 * tilesPerBay;
  const pool: BuildingType[] = [];

  // Garante distribuição equilibrada entre os 6 tipos de construção
  while (pool.length < totalNeeded) {
    const batch = [...ALL_BUILDING_TYPES];
    for (let i = batch.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [batch[i], batch[j]] = [batch[j], batch[i]];
    }
    pool.push(...batch);
  }

  const market: Record<string, BuildingType[]> = {};
  let cursor = 0;
  for (let bay = 1; bay <= 6; bay++) {
    market[String(bay)] = pool.slice(cursor, cursor + tilesPerBay);
    cursor += tilesPerBay;
  }
  return market;
}

export function createEmptyPlayer(
  id: string,
  name: string,
  colorIndex: number,
  isHost: boolean,
  joinedAt = new Date().toISOString(),
): AlamedaPlayer {
  return {
    id,
    name: name.trim(),
    color: PLAYER_COLORS[colorIndex % PLAYER_COLORS.length],
    isHost,
    joinedAt,
    board: {},
    stock: [],
    goods: { coffee: 0, sugar: 0, cocoa: 0 },
    adjustTokens: 1,
    coins: 1,
    score: 0,
    completedDistricts: [],
    dice: [1, 1],
    diceUsed: [false, false],
    freeBuildPending: false,
    boughtWithCoinsThisTurn: false,
    turnOrderTrack: 0,
    scoreBreakdown: {
      buildings: 0,
      farmCombos: 0,
      districts: 0,
      goodsDelivered: 0,
      endCoins: 0,
      endGoods: 0,
      endLargestGroup: 0,
    },
  };
}

export function createAlamedaRoomState(
  code: string,
  hostId: string,
  hostName: string,
  settings: AlamedaSettings,
): AlamedaRoomState {
  const now = new Date().toISOString();
  const clampedMax = Math.min(6, Math.max(2, settings.maxPlayers || 6));
  const cleanSettings: AlamedaSettings = {
    duration: settings.duration === 'fast' ? 'fast' : 'classic',
    timerPreset: settings.timerPreset ?? 'off',
    maxPlayers: clampedMax,
  };

  return {
    code: code.trim().toUpperCase(),
    gameType: 'alameda-colonial',
    status: 'lobby',
    hostId,
    settings: cleanSettings,
    players: [createEmptyPlayer(hostId, hostName, 0, true, now)],
    epoch: 1,
    totalEpochs: cleanSettings.duration === 'fast' ? 3 : 4,
    round: 1,
    turnOrder: [hostId],
    currentTurnIndex: 0,
    turnNumber: 0,
    turnEndsAt: null,
    market: { '1': [], '2': [], '3': [], '4': [], '5': [], '6': [] },
    lastAction: null,
    version: 1,
    roundNumber: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export function addAlamedaPlayer(
  state: AlamedaRoomState,
  playerId: string,
  nickname: string,
): AlamedaRoomState {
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

  const nextPlayer = createEmptyPlayer(playerId, nickname, state.players.length, false);
  return {
    ...state,
    players: [...state.players, nextPlayer],
    updatedAt: new Date().toISOString(),
  };
}

export function removeAlamedaPlayer(
  state: AlamedaRoomState,
  playerId: string,
): AlamedaRoomState {
  const remaining = state.players.filter((p) => p.id !== playerId);
  if (remaining.length === 0) {
    return { ...state, players: [], updatedAt: new Date().toISOString() };
  }

  let nextHostId = state.hostId;
  if (nextHostId === playerId) {
    nextHostId = remaining[0].id;
  }

  const updatedPlayers = remaining.map((p) => ({
    ...p,
    isHost: p.id === nextHostId,
  }));

  const nextTurnOrder = state.turnOrder.filter((id) => id !== playerId);
  const nextTurnIndex =
    nextTurnOrder.length > 0 ? state.currentTurnIndex % nextTurnOrder.length : 0;

  return {
    ...state,
    hostId: nextHostId,
    players: updatedPlayers,
    turnOrder: nextTurnOrder,
    currentTurnIndex: nextTurnIndex,
    updatedAt: new Date().toISOString(),
  };
}

export function startAlamedaMatch(
  state: AlamedaRoomState,
  hostId: string,
  overrideSettings?: AlamedaSettings,
  rng: () => number = Math.random,
): AlamedaRoomState {
  if (state.hostId !== hostId) {
    throw new Error('Apenas o anfitrião pode iniciar a partida.');
  }
  if (state.players.length < 2) {
    throw new Error('É necessário pelo menos 2 jogadores para começar.');
  }

  const settings = overrideSettings ?? state.settings;
  const totalEpochs = settings.duration === 'fast' ? 3 : 4;
  const now = new Date().toISOString();

  // Embaralha ordem inicial
  const ids = state.players.map((p) => p.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }

  const freshPlayers: AlamedaPlayer[] = state.players.map((p, idx) => ({
    ...createEmptyPlayer(p.id, p.name, idx, p.isHost, p.joinedAt),
    color: p.color,
    dice: rollTwoDice(rng),
    diceUsed: [false, false],
  }));

  return {
    ...state,
    status: 'playing',
    settings,
    players: freshPlayers,
    epoch: 1,
    totalEpochs,
    round: 1,
    turnOrder: ids,
    currentTurnIndex: 0,
    turnNumber: 1,
    turnEndsAt: computeAlamedaTurnEndsAt(settings.timerPreset),
    market: generateMarketForEpoch(freshPlayers.length, rng),
    lastAction: null,
    roundNumber: state.roundNumber + 1,
    updatedAt: now,
  };
}

export function getActivePlayer(state: AlamedaRoomState): AlamedaPlayer | null {
  const id = state.turnOrder[state.currentTurnIndex];
  return state.players.find((p) => p.id === id) ?? null;
}

export function getValidBuildableHexes(
  board: Record<string, BuildingType>,
  buildingType: BuildingType,
  requiredDie: number | null, // null = free build (Sobrado combo)
): number[] {
  const valid: number[] = [];
  for (const cell of HEX_CELLS) {
    if (cell.isCenter) continue;
    if (cell.acceptedType !== buildingType) continue;
    if (requiredDie !== null && cell.requiredDie !== requiredDie) continue;
    if (!isHexAdjacentToBuilt(board, cell.id)) continue;
    valid.push(cell.id);
  }
  return valid;
}

export function hasAnyFreeBuildOption(player: AlamedaPlayer): boolean {
  return player.stock.some((tile) => getValidBuildableHexes(player.board, tile, null).length > 0);
}

export interface DieActionOptions {
  dieValue: number;
  canTakeFromBay: boolean;
  bayTiles: BuildingType[];
  buildOptions: Array<{ stockIndex: number; building: BuildingType; hexIds: number[] }>;
  dispatchableGoods: GoodsType[];
  canRest: boolean;
}

export function getValidActionsForDie(
  state: AlamedaRoomState,
  playerId: string,
  dieIndex: 0 | 1,
): DieActionOptions | null {
  if (state.status !== 'playing') return null;
  const active = getActivePlayer(state);
  if (!active || active.id !== playerId || active.diceUsed[dieIndex]) return null;

  const dieValue = active.dice[dieIndex];
  const bayTiles = state.market[String(dieValue)] ?? [];
  const canTakeFromBay = active.stock.length < MAX_STOCK_SIZE && bayTiles.length > 0;

  const buildOptions: Array<{ stockIndex: number; building: BuildingType; hexIds: number[] }> = [];
  active.stock.forEach((building, stockIndex) => {
    const hexIds = getValidBuildableHexes(active.board, building, dieValue);
    if (hexIds.length > 0) {
      buildOptions.push({ stockIndex, building, hexIds });
    }
  });

  const dispatchableGoods = ALL_GOODS_TYPES.filter((g) => (active.goods[g] ?? 0) > 0);

  return {
    dieValue,
    canTakeFromBay,
    bayTiles,
    buildOptions,
    dispatchableGoods,
    canRest: true,
  };
}

/**
 * Ajusta o valor de um dado em +1 ou -1 (dando a volta 6 ↔ 1) gastando 1 ficha de ajuste.
 */
export function adjustDie(
  state: AlamedaRoomState,
  playerId: string,
  dieIndex: 0 | 1,
  delta: 1 | -1,
): AlamedaRoomState {
  if (state.status !== 'playing') throw new Error('Partida não está ativa.');
  const active = getActivePlayer(state);
  if (!active || active.id !== playerId) throw new Error('Não é a sua vez.');
  if (active.freeBuildPending) throw new Error('Conclua ou pule o combo do Sobrado primeiro.');
  if (active.diceUsed[dieIndex]) throw new Error('Este dado já foi usado neste turno.');
  if (active.adjustTokens < 1) throw new Error('Sem fichas de ajuste disponíveis.');

  const cur = active.dice[dieIndex];
  const nextVal = ((cur - 1 + delta + 6) % 6) + 1;
  const nextDice: [number, number] = [...active.dice] as [number, number];
  nextDice[dieIndex] = nextVal;

  return {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId
        ? { ...p, dice: nextDice, adjustTokens: p.adjustTokens - 1 }
        : p,
    ),
    updatedAt: new Date().toISOString(),
  };
}

function finalizeAlamedaScores(state: AlamedaRoomState): AlamedaRoomState {
  const finalizedPlayers = state.players.map((p) => {
    const endCoins = p.coins;
    const endGoods = p.goods.coffee + p.goods.sugar + p.goods.cocoa;
    const endLargestGroup = getLargestConnectedBuiltGroup(p.board);
    const bonusTotal = endCoins + endGoods + endLargestGroup;
    return {
      ...p,
      score: p.score + bonusTotal,
      scoreBreakdown: {
        ...p.scoreBreakdown,
        endCoins,
        endGoods,
        endLargestGroup,
      },
    };
  });

  return {
    ...state,
    status: 'finished',
    players: finalizedPlayers,
    turnEndsAt: null,
    updatedAt: new Date().toISOString(),
  };
}

function advanceTurnIfComplete(
  state: AlamedaRoomState,
  rng: () => number = Math.random,
  nowMs = Date.now(),
): AlamedaRoomState {
  const active = getActivePlayer(state);
  if (!active) return state;

  // Se ainda tem combo pendente ou algum dado livre, continua no mesmo jogador
  if (active.freeBuildPending || !active.diceUsed[0] || !active.diceUsed[1]) {
    return state;
  }

  const nextTurnNumber = state.turnNumber + 1;
  const nextIdx = state.currentTurnIndex + 1;

  // Ainda há jogadores nesta rodada
  if (nextIdx < state.turnOrder.length) {
    const nextPlayerId = state.turnOrder[nextIdx];
    return {
      ...state,
      currentTurnIndex: nextIdx,
      turnNumber: nextTurnNumber,
      turnEndsAt: computeAlamedaTurnEndsAt(state.settings.timerPreset, nowMs),
      players: state.players.map((p) =>
        p.id === nextPlayerId ? { ...p, boughtWithCoinsThisTurn: false } : p,
      ),
      updatedAt: new Date(nowMs).toISOString(),
    };
  }

  // Fim da rodada atual!
  const isEndOfEpoch = state.round >= ROUNDS_PER_EPOCH;
  if (isEndOfEpoch && state.epoch >= state.totalEpochs) {
    return finalizeAlamedaScores(state);
  }

  const nextEpoch = isEndOfEpoch ? state.epoch + 1 : state.epoch;
  const nextRound = isEndOfEpoch ? 1 : state.round + 1;

  // Ordena ordem de turno pelo progresso de Porto/Estrada (desc), mantendo ordem anterior em empate
  const prevOrderIndex = new Map(state.turnOrder.map((id, i) => [id, i]));
  const sortedTurnOrder = [...state.players]
    .sort((a, b) => {
      if (b.turnOrderTrack !== a.turnOrderTrack) return b.turnOrderTrack - a.turnOrderTrack;
      return (prevOrderIndex.get(a.id) ?? 0) - (prevOrderIndex.get(b.id) ?? 0);
    })
    .map((p) => p.id);

  const rolledPlayers = state.players.map((p) => ({
    ...p,
    dice: rollTwoDice(rng),
    diceUsed: [false, false] as [boolean, boolean],
    freeBuildPending: false,
    boughtWithCoinsThisTurn: false,
  }));

  return {
    ...state,
    epoch: nextEpoch,
    round: nextRound,
    turnOrder: sortedTurnOrder,
    currentTurnIndex: 0,
    turnNumber: nextTurnNumber,
    turnEndsAt: computeAlamedaTurnEndsAt(state.settings.timerPreset, nowMs),
    market: isEndOfEpoch
      ? generateMarketForEpoch(rolledPlayers.length, rng)
      : state.market,
    players: rolledPlayers,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

/**
 * Ação 1: Recolher peça da baia correspondente ao valor do dado.
 */
export function actionTakeFromMarket(
  state: AlamedaRoomState,
  playerId: string,
  dieIndex: 0 | 1,
  slotIndex: number,
  rng: () => number = Math.random,
): AlamedaRoomState {
  if (state.status !== 'playing') throw new Error('Partida não está ativa.');
  const active = getActivePlayer(state);
  if (!active || active.id !== playerId) throw new Error('Não é a sua vez.');
  if (active.freeBuildPending) throw new Error('Conclua ou pule o combo do Sobrado primeiro.');
  if (active.diceUsed[dieIndex]) throw new Error('Este dado já foi usado.');
  if (active.stock.length >= MAX_STOCK_SIZE) throw new Error('Seu estoque está cheio (máx. 3 peças).');

  const bay = active.dice[dieIndex];
  const bayKey = String(bay);
  const bayTiles = state.market[bayKey] ?? [];
  if (slotIndex < 0 || slotIndex >= bayTiles.length) {
    throw new Error('Peça indisponível nesta baia.');
  }

  const tile = bayTiles[slotIndex];
  const nextBay = bayTiles.filter((_, i) => i !== slotIndex);
  const nextDiceUsed: [boolean, boolean] = [...active.diceUsed] as [boolean, boolean];
  nextDiceUsed[dieIndex] = true;

  const now = new Date().toISOString();
  const action: AlamedaActionEvent = {
    id: generateId(),
    type: 'take_market',
    actorId: active.id,
    actorName: active.name,
    actorColor: active.color,
    building: tile,
    bay,
    createdAt: now,
  };

  const nextState: AlamedaRoomState = {
    ...state,
    market: { ...state.market, [bayKey]: nextBay },
    players: state.players.map((p) =>
      p.id === playerId
        ? { ...p, stock: [...p.stock, tile], diceUsed: nextDiceUsed }
        : p,
    ),
    lastAction: action,
    updatedAt: now,
  };

  return advanceTurnIfComplete(nextState, rng);
}

/**
 * Ação 2 (e Combo do Sobrado): Construir peça do estoque em um hexágono adjacente válido.
 * Se `dieIndex === null`, executa a construção extra gratuita do Sobrado (`freeBuildPending`).
 */
export function actionBuildTile(
  state: AlamedaRoomState,
  playerId: string,
  dieIndex: 0 | 1 | null,
  stockIndex: number,
  hexId: number,
  rng: () => number = Math.random,
): AlamedaRoomState {
  if (state.status !== 'playing') throw new Error('Partida não está ativa.');
  const active = getActivePlayer(state);
  if (!active || active.id !== playerId) throw new Error('Não é a sua vez.');

  const isFreeBuild = dieIndex === null;
  if (isFreeBuild) {
    if (!active.freeBuildPending) throw new Error('Nenhum combo de construção extra ativo.');
  } else {
    if (active.freeBuildPending) throw new Error('Conclua ou pule o combo do Sobrado primeiro.');
    if (active.diceUsed[dieIndex]) throw new Error('Este dado já foi usado.');
  }

  if (stockIndex < 0 || stockIndex >= active.stock.length) {
    throw new Error('Peça inválida no estoque.');
  }

  const building = active.stock[stockIndex];
  const cell = getHexCell(hexId);
  if (!cell || cell.isCenter) throw new Error('Hexágono inválido.');
  if (cell.acceptedType !== building) {
    throw new Error('Este hexágono não aceita esse tipo de construção.');
  }
  if (!isHexAdjacentToBuilt(active.board, hexId)) {
    throw new Error('A construção deve ser vizinha a uma peça já construída no seu mapa.');
  }
  if (!isFreeBuild && cell.requiredDie !== active.dice[dieIndex]) {
    throw new Error(`Este hexágono exige o dado ${cell.requiredDie}.`);
  }

  const nextBoard: Record<string, BuildingType> = {
    ...active.board,
    [String(hexId)]: building,
  };
  const nextStock = active.stock.filter((_, i) => i !== stockIndex);
  const nextDiceUsed: [boolean, boolean] = [...active.diceUsed] as [boolean, boolean];
  if (!isFreeBuild && dieIndex !== null) {
    nextDiceUsed[dieIndex] = true;
  }

  let scoreGain = 0;
  let buildingPts = 0;
  let farmComboPts = 0;
  let districtPts = 0;
  let goodsDeliveredPts = 0;
  let adjustTokens = active.adjustTokens;
  let coins = active.coins;
  let turnOrderTrack = active.turnOrderTrack;
  const goods: Record<GoodsType, number> = { ...active.goods };
  let freeBuildPending = false;
  let triggeredCombo = false;

  // Efeitos imediatos dos 6 tipos de construção
  if (building === 'farm') {
    const connectedOthers = countConnectedSameTypeInDistrict(nextBoard, hexId, 'farm');
    buildingPts = 2;
    farmComboPts = connectedOthers;
    scoreGain += buildingPts + farmComboPts;
  } else if (building === 'mill') {
    const totalSacks = goods.coffee + goods.sugar + goods.cocoa;
    const producedType = ALL_GOODS_TYPES[totalSacks % ALL_GOODS_TYPES.length];
    goods[producedType] += 1;
  } else if (building === 'workshop') {
    adjustTokens += 2;
  } else if (building === 'manor') {
    // Combo! Permite construir 1 peça extra do estoque em espaço válido sem gastar dado
    const canChain = nextStock.some((t) => getValidBuildableHexes(nextBoard, t, null).length > 0);
    if (canChain) {
      freeBuildPending = true;
      triggeredCombo = true;
    } else {
      buildingPts = 1;
      scoreGain += 1;
    }
  } else if (building === 'port') {
    // Entrega automaticamente até 2 sacas do armazém (+3 pts e +1 moeda cada) e avança na ordem de turno
    let toDeliver = 2;
    let delivered = 0;
    for (const gType of ALL_GOODS_TYPES) {
      while (goods[gType] > 0 && toDeliver > 0) {
        goods[gType] -= 1;
        toDeliver -= 1;
        delivered += 1;
      }
    }
    goodsDeliveredPts = delivered * 3;
    scoreGain += goodsDeliveredPts;
    coins += delivered;
    turnOrderTrack += 1;
  } else if (building === 'chapel') {
    buildingPts = 3;
    scoreGain += 3;
    coins += 1;
  }

  // Verifica se completou o bairro
  const completedDistricts = [...active.completedDistricts];
  let completedDistrictNow: number | undefined;
  if (cell.district >= 0 && !completedDistricts.includes(cell.district)) {
    const districtCells = getDistrictCells(cell.district);
    if (districtCells.every((dc) => isHexBuilt(nextBoard, dc.id))) {
      completedDistricts.push(cell.district);
      completedDistrictNow = cell.district;
      districtPts = getDistrictCompletionBonus(state.epoch);
      scoreGain += districtPts;
    }
  }

  const now = new Date().toISOString();
  const action: AlamedaActionEvent = {
    id: generateId(),
    type:
      completedDistrictNow !== undefined
        ? 'district_bonus'
        : triggeredCombo
          ? 'build_combo'
          : 'build_tile',
    actorId: active.id,
    actorName: active.name,
    actorColor: active.color,
    building,
    points: scoreGain,
    district: completedDistrictNow,
    createdAt: now,
  };

  const nextState: AlamedaRoomState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            board: nextBoard,
            stock: nextStock,
            goods,
            adjustTokens,
            coins,
            turnOrderTrack,
            completedDistricts,
            score: p.score + scoreGain,
            diceUsed: nextDiceUsed,
            freeBuildPending,
            scoreBreakdown: {
              ...p.scoreBreakdown,
              buildings: p.scoreBreakdown.buildings + buildingPts,
              farmCombos: p.scoreBreakdown.farmCombos + farmComboPts,
              districts: p.scoreBreakdown.districts + districtPts,
              goodsDelivered: p.scoreBreakdown.goodsDelivered + goodsDeliveredPts,
            },
          }
        : p,
    ),
    lastAction: action,
    updatedAt: now,
  };

  return advanceTurnIfComplete(nextState, rng);
}

/**
 * Permite pular o combo gratuito do Sobrado se o jogador preferir guardar a peça.
 */
export function actionSkipFreeBuild(
  state: AlamedaRoomState,
  playerId: string,
  rng: () => number = Math.random,
): AlamedaRoomState {
  if (state.status !== 'playing') return state;
  const active = getActivePlayer(state);
  if (!active || active.id !== playerId || !active.freeBuildPending) return state;

  const nextState: AlamedaRoomState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, freeBuildPending: false } : p,
    ),
    updatedAt: new Date().toISOString(),
  };

  return advanceTurnIfComplete(nextState, rng);
}

/**
 * Ação 3: Despachar produção — vende todas as sacas de um mesmo tipo (+3 pts e +1 moeda cada).
 */
export function actionDispatchGoods(
  state: AlamedaRoomState,
  playerId: string,
  dieIndex: 0 | 1,
  goodsType: GoodsType,
  rng: () => number = Math.random,
): AlamedaRoomState {
  if (state.status !== 'playing') throw new Error('Partida não está ativa.');
  const active = getActivePlayer(state);
  if (!active || active.id !== playerId) throw new Error('Não é a sua vez.');
  if (active.freeBuildPending) throw new Error('Conclua ou pule o combo do Sobrado primeiro.');
  if (active.diceUsed[dieIndex]) throw new Error('Este dado já foi usado.');

  const sacks = active.goods[goodsType] ?? 0;
  if (sacks <= 0) throw new Error('Nenhuma saca desse tipo no armazém.');

  const points = sacks * 3;
  const nextGoods = { ...active.goods, [goodsType]: 0 };
  const nextDiceUsed: [boolean, boolean] = [...active.diceUsed] as [boolean, boolean];
  nextDiceUsed[dieIndex] = true;

  const now = new Date().toISOString();
  const action: AlamedaActionEvent = {
    id: generateId(),
    type: 'dispatch_goods',
    actorId: active.id,
    actorName: active.name,
    actorColor: active.color,
    goods: goodsType,
    sacks,
    points,
    createdAt: now,
  };

  const nextState: AlamedaRoomState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            goods: nextGoods,
            coins: p.coins + sacks,
            score: p.score + points,
            diceUsed: nextDiceUsed,
            scoreBreakdown: {
              ...p.scoreBreakdown,
              goodsDelivered: p.scoreBreakdown.goodsDelivered + points,
            },
          }
        : p,
    ),
    lastAction: action,
    updatedAt: now,
  };

  return advanceTurnIfComplete(nextState, rng);
}

/**
 * Ação 4: Descanso / Reajuste — troca qualquer dado por +2 fichas de ajuste (±1).
 */
export function actionRestForTokens(
  state: AlamedaRoomState,
  playerId: string,
  dieIndex: 0 | 1,
  rng: () => number = Math.random,
): AlamedaRoomState {
  if (state.status !== 'playing') throw new Error('Partida não está ativa.');
  const active = getActivePlayer(state);
  if (!active || active.id !== playerId) throw new Error('Não é a sua vez.');
  if (active.freeBuildPending) throw new Error('Conclua ou pule o combo do Sobrado primeiro.');
  if (active.diceUsed[dieIndex]) throw new Error('Este dado já foi usado.');

  const nextDiceUsed: [boolean, boolean] = [...active.diceUsed] as [boolean, boolean];
  nextDiceUsed[dieIndex] = true;

  const now = new Date().toISOString();
  const action: AlamedaActionEvent = {
    id: generateId(),
    type: 'rest_tokens',
    actorId: active.id,
    actorName: active.name,
    actorColor: active.color,
    createdAt: now,
  };

  const nextState: AlamedaRoomState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId
        ? { ...p, adjustTokens: p.adjustTokens + 2, diceUsed: nextDiceUsed }
        : p,
    ),
    lastAction: action,
    updatedAt: now,
  };

  return advanceTurnIfComplete(nextState, rng);
}

/**
 * Compra com moedas: 2 moedas coloniais permitem pegar 1 peça extra de qualquer baia (1× por turno).
 */
export function actionBuyWithCoins(
  state: AlamedaRoomState,
  playerId: string,
  bay: number,
  slotIndex: number,
): AlamedaRoomState {
  if (state.status !== 'playing') throw new Error('Partida não está ativa.');
  const active = getActivePlayer(state);
  if (!active || active.id !== playerId) throw new Error('Não é a sua vez.');
  if (active.boughtWithCoinsThisTurn) throw new Error('Você já usou a compra com moedas neste turno.');
  if (active.coins < COINS_FOR_BONUS_TILE) {
    throw new Error(`Você precisa de ${COINS_FOR_BONUS_TILE} moedas coloniais.`);
  }
  if (active.stock.length >= MAX_STOCK_SIZE) {
    throw new Error('Seu estoque está cheio (máx. 3 peças).');
  }

  const bayKey = String(bay);
  const bayTiles = state.market[bayKey] ?? [];
  if (slotIndex < 0 || slotIndex >= bayTiles.length) {
    throw new Error('Peça indisponível nesta baia.');
  }

  const tile = bayTiles[slotIndex];
  const nextBay = bayTiles.filter((_, i) => i !== slotIndex);
  const now = new Date().toISOString();
  const action: AlamedaActionEvent = {
    id: generateId(),
    type: 'buy_coins',
    actorId: active.id,
    actorName: active.name,
    actorColor: active.color,
    building: tile,
    bay,
    createdAt: now,
  };

  return {
    ...state,
    market: { ...state.market, [bayKey]: nextBay },
    players: state.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            coins: p.coins - COINS_FOR_BONUS_TILE,
            stock: [...p.stock, tile],
            boughtWithCoinsThisTurn: true,
          }
        : p,
    ),
    lastAction: action,
    updatedAt: now,
  };
}

/**
 * Timeout idempotente: se o tempo zerar, recolhe +2 fichas de ajuste por dado restante e passa a vez.
 */
export function applyAlamedaTimeout(
  state: AlamedaRoomState,
  expectedTurnEndsAt: string,
  nowMs = Date.now(),
  rng: () => number = Math.random,
): AlamedaRoomState {
  if (state.status !== 'playing') return state;
  if (!state.turnEndsAt || state.turnEndsAt !== expectedTurnEndsAt) return state;

  const endsMs = Date.parse(state.turnEndsAt);
  if (Number.isNaN(endsMs) || nowMs < endsMs) return state;

  const active = getActivePlayer(state);
  if (!active) return state;

  const unusedCount = (active.diceUsed[0] ? 0 : 1) + (active.diceUsed[1] ? 0 : 1);
  const tokensGain = Math.max(2, unusedCount * 2);
  const now = new Date(nowMs).toISOString();

  const action: AlamedaActionEvent = {
    id: generateId(),
    type: 'turn_timeout',
    actorId: active.id,
    actorName: active.name,
    actorColor: active.color,
    createdAt: now,
  };

  const updated: AlamedaRoomState = {
    ...state,
    players: state.players.map((p) =>
      p.id === active.id
        ? {
            ...p,
            adjustTokens: p.adjustTokens + tokensGain,
            diceUsed: [true, true],
            freeBuildPending: false,
          }
        : p,
    ),
    lastAction: action,
    updatedAt: now,
  };

  return advanceTurnIfComplete(updated, rng, nowMs);
}

export function getRankedPlayers(state: AlamedaRoomState): AlamedaPlayer[] {
  return [...state.players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const builtA = Object.keys(a.board).filter((k) => Number(k) !== CENTER_HEX_ID).length;
    const builtB = Object.keys(b.board).filter((k) => Number(k) !== CENTER_HEX_ID).length;
    if (builtB !== builtA) return builtB - builtA;
    return b.coins - a.coins;
  });
}
