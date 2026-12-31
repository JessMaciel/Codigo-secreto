import { describe, expect, it } from 'vitest';
import {
  actionBuildTile,
  actionBuyWithCoins,
  actionDispatchGoods,
  actionRestForTokens,
  actionTakeFromMarket,
  addAlamedaPlayer,
  adjustDie,
  ALL_BUILDING_TYPES,
  applyAlamedaTimeout,
  createAlamedaRoomState,
  generateMarketForEpoch,
  getActivePlayer,
  getDistrictCompletionBonus,
  getRankedPlayers,
  startAlamedaMatch,
} from './engine';
import {
  CENTER_HEX_ID,
  DISTRICT_IDS,
  getDistrictCells,
  getHexNeighbors,
  HEX_CELLS,
  isHexAdjacentToBuilt,
} from './hexMap';
import type { AlamedaSettings } from '../types';

const DEFAULT_SETTINGS: AlamedaSettings = {
  duration: 'fast',
  timerPreset: 'fast',
  maxPlayers: 6,
};

describe('Alameda Colonial — Mapa Hexagonal (19 hexágonos 3-4-5-4-3)', () => {
  it('possui exatamente 19 hexágonos, Praça Central no centro e 3 espaços para cada um dos 6 tipos', () => {
    expect(HEX_CELLS).toHaveLength(19);
    const center = HEX_CELLS[CENTER_HEX_ID];
    expect(center.isCenter).toBe(true);
    expect(center.acceptedType).toBe('plaza');

    // 6 vizinhos imediatos da Praça cobrem todos os 6 tipos e todos os dados 1..6
    const centerNeighbors = getHexNeighbors(CENTER_HEX_ID);
    expect(centerNeighbors).toHaveLength(6);
    const neighborTypes = new Set(centerNeighbors.map((id) => HEX_CELLS[id].acceptedType));
    const neighborDice = new Set(centerNeighbors.map((id) => HEX_CELLS[id].requiredDie));
    expect(neighborTypes.size).toBe(6);
    expect(neighborDice.size).toBe(6);

    // Cada tipo aparece exatamente 3 vezes nos 18 hexágonos construíveis
    for (const b of ALL_BUILDING_TYPES) {
      expect(HEX_CELLS.filter((c) => c.acceptedType === b)).toHaveLength(3);
    }

    // 5 bairros cobrindo todos os 18 hexágonos construíveis
    const totalDistrictHexes = DISTRICT_IDS.reduce<number>(
      (sum, d) => sum + getDistrictCells(d).length,
      0,
    );
    expect(totalDistrictHexes).toBe(18);
  });

  it('valida adjacência orgânica a partir da Praça Inicial', () => {
    const emptyBoard = {};
    // Hex 4 é vizinho da Praça (id 9) -> válido
    expect(isHexAdjacentToBuilt(emptyBoard, 4)).toBe(true);
    // Hex 0 está na borda externa (não vizinho da Praça) -> inválido antes de construir hex 4
    expect(isHexAdjacentToBuilt(emptyBoard, 0)).toBe(false);
    // Depois de construir hex 4, hex 0 passa a ser adjacente!
    expect(isHexAdjacentToBuilt({ '4': 'farm' }, 0)).toBe(true);
  });
});

describe('Alameda Colonial — Mercado, Dados, 6 Construções, Combos e Timeout', () => {
  it('escala o Mercado Central: 2 peças/baia para 2-3 jogadores e 3 peças/baia para 4-6 jogadores', () => {
    const m2 = generateMarketForEpoch(2);
    const m3 = generateMarketForEpoch(3);
    const m4 = generateMarketForEpoch(4);
    const m6 = generateMarketForEpoch(6);

    for (let bay = 1; bay <= 6; bay++) {
      expect(m2[String(bay)]).toHaveLength(2);
      expect(m3[String(bay)]).toHaveLength(2);
      expect(m4[String(bay)]).toHaveLength(3);
      expect(m6[String(bay)]).toHaveLength(3);
    }
  });

  it('ajusta dado em ±1 dando a volta 6 ↔ 1 e aplica compra com 2 moedas', () => {
    let room = createAlamedaRoomState('AL01', 'p1', 'Ana', DEFAULT_SETTINGS);
    room = addAlamedaPlayer(room, 'p2', 'Beto');
    room = startAlamedaMatch(room, 'p1', DEFAULT_SETTINGS, () => 0.5);

    const active = getActivePlayer(room)!;
    // Seta dado[0] = 6 e 2 fichas de ajuste, 2 moedas
    room = {
      ...room,
      players: room.players.map((p) =>
        p.id === active.id ? { ...p, dice: [6, 1], adjustTokens: 2, coins: 2 } : p,
      ),
    };

    // 6 + 1 -> 1
    room = adjustDie(room, active.id, 0, 1);
    expect(getActivePlayer(room)!.dice[0]).toBe(1);
    expect(getActivePlayer(room)!.adjustTokens).toBe(1);

    // 1 - 1 -> 6
    room = adjustDie(room, active.id, 0, -1);
    expect(getActivePlayer(room)!.dice[0]).toBe(6);
    expect(getActivePlayer(room)!.adjustTokens).toBe(0);

    // Compra com 2 moedas de qualquer baia (1x por turno)
    room = actionBuyWithCoins(room, active.id, 3, 0);
    expect(getActivePlayer(room)!.coins).toBe(0);
    expect(getActivePlayer(room)!.stock).toHaveLength(1);
    expect(getActivePlayer(room)!.boughtWithCoinsThisTurn).toBe(true);
    expect(() => actionBuyWithCoins(room, active.id, 3, 0)).toThrow();
  });

  it('aplica efeitos das 6 construções, combo do Sobrado, bônus de Fazenda conectada e conclusão de bairro', () => {
    let room = createAlamedaRoomState('AL02', 'p1', 'Ana', DEFAULT_SETTINGS);
    room = addAlamedaPlayer(room, 'p2', 'Beto');
    room = startAlamedaMatch(room, 'p1', DEFAULT_SETTINGS, () => 0.1);

    const active = getActivePlayer(room)!;
    // Prepara jogador com estoque ['manor', 'farm', 'chapel'] e dados [4, 2]
    room = {
      ...room,
      players: room.players.map((p) =>
        p.id === active.id
          ? {
              ...p,
              stock: ['manor', 'farm', 'chapel'],
              dice: [4, 2],
              diceUsed: [false, false],
              goods: { coffee: 2, sugar: 0, cocoa: 0 },
            }
          : p,
      ),
    };

    // 1) Constrói Sobrado (manor) no hex 10 (dado 4, vizinho da Praça) -> ativa COMBO gratuito!
    room = actionBuildTile(room, active.id, 0, 0, 10);
    let me = room.players.find((p) => p.id === active.id)!;
    expect(me.board['10']).toBe('manor');
    expect(me.freeBuildPending).toBe(true);
    expect(me.diceUsed).toEqual([true, false]);

    // 2) Usa combo gratuito (dieIndex = null) para construir Fazenda (farm) no hex 4 (dado 1 — ignorado no combo!) -> +2 pts
    room = actionBuildTile(room, active.id, null, 0, 4);
    me = room.players.find((p) => p.id === active.id)!;
    expect(me.board['4']).toBe('farm');
    expect(me.freeBuildPending).toBe(false);
    expect(me.score).toBe(2);

    // 3) Constrói 2ª Fazenda conectada no mesmo bairro (hex 0, dado 2, vizinho do hex 4) -> +2 + 1 combo = +3 pts!
    room = {
      ...room,
      players: room.players.map((p) =>
        p.id === active.id ? { ...p, stock: ['farm'] } : p,
      ),
    };
    room = actionBuildTile(room, active.id, 1, 0, 0);
    me = room.players.find((p) => p.id === active.id)!;
    expect(me.board['0']).toBe('farm');
    expect(me.score).toBe(5); // 2 + (2 + 1)
    expect(me.scoreBreakdown.farmCombos).toBe(1);

    // Como os 2 dados foram usados, a vez já passou para o próximo jogador!
    expect(getActivePlayer(room)!.id).not.toBe(active.id);
  });

  it('concede bônus imediato de bairro completo, despacho de sacas, descanso e timeout idempotente', () => {
    let room = createAlamedaRoomState('AL03', 'p1', 'Ana', DEFAULT_SETTINGS);
    room = addAlamedaPlayer(room, 'p2', 'Beto');
    room = startAlamedaMatch(room, 'p1', DEFAULT_SETTINGS, () => 0.2);

    const active = getActivePlayer(room)!;
    // Distrito 4 = hexes [14 (port, 6), 15 (workshop, 2), 18 (mill, 1)]
    // Deixa 14 e 15 já construídos e constrói 18 (mill, dado 1) para fechar o Distrito 4 na Época 1 (+8 pts!)
    room = {
      ...room,
      players: room.players.map((p) =>
        p.id === active.id
          ? {
              ...p,
              board: { '14': 'port', '15': 'workshop' },
              stock: ['mill'],
              dice: [1, 3],
              diceUsed: [false, false],
              goods: { coffee: 2, sugar: 0, cocoa: 0 },
            }
          : p,
      ),
    };

    room = actionBuildTile(room, active.id, 0, 0, 18);
    let me = room.players.find((p) => p.id === active.id)!;
    expect(me.completedDistricts).toContain(4);
    expect(me.score).toBe(getDistrictCompletionBonus(1)); // 8 pts
    expect(me.goods.coffee + me.goods.sugar + me.goods.cocoa).toBe(3); // +1 saca do Engenho

    // Despacha 2 sacas de café com o dado 1 -> +6 pts e +2 moedas
    room = actionDispatchGoods(room, active.id, 1, 'coffee');
    me = room.players.find((p) => p.id === active.id)!;
    expect(me.goods.coffee).toBe(0);
    expect(me.score).toBe(8 + 6);
    expect(me.coins).toBe(1 + 2);

    // Timeout idempotente para o próximo jogador
    const secondPlayer = getActivePlayer(room)!;
    expect(room.turnEndsAt).toBeTruthy();
    const expiredAt = Date.parse(room.turnEndsAt!) + 1000;
    const afterTimeout = applyAlamedaTimeout(room, room.turnEndsAt!, expiredAt);
    const secondAfter = afterTimeout.players.find((p) => p.id === secondPlayer.id)!;
    expect(secondAfter.adjustTokens).toBeGreaterThanOrEqual(5); // 1 inicial + 4 de 2 dados
    expect(afterTimeout.lastAction?.type).toBe('turn_timeout');

    // Chamada repetida com mesmo expectedTurnEndsAt não avança novamente
    expect(applyAlamedaTimeout(afterTimeout, room.turnEndsAt!, expiredAt + 500)).toBe(afterTimeout);

    // Verifica ranking e ação de pegar do mercado / descanso
    const ranked = getRankedPlayers(afterTimeout);
    expect(ranked[0].id).toBe(active.id);
    const nextActive = getActivePlayer(afterTimeout)!;
    const afterTake = actionTakeFromMarket(afterTimeout, nextActive.id, 0, 0);
    const afterRest = actionRestForTokens(afterTake, nextActive.id, 1);
    expect(afterRest.players.find((p) => p.id === nextActive.id)!.adjustTokens).toBeGreaterThanOrEqual(3);
  });
});
