import { describe, expect, it } from 'vitest';
import { buildShuffledDeck, DECK_CARD_MODELS, STARTER_CARD } from '../data/cards';
import {
  addNebulosaPlayer,
  calculatePlayerScore,
  chooseRoundAction,
  confirmBuildCard,
  confirmExploreSelection,
  createNebulosaRoomState,
  executeSellWithCard,
  getEffectiveBuildCost,
  skipOrFinishPhase,
  startNebulosaMatch,
} from './engine';
import type { NebulosaSettings } from '../types';

const SETTINGS: NebulosaSettings = { maxPlayers: 5, timerPreset: 'off' };

describe('Estação Nebulosa — Baralho (PT/EN/FR)', () => {
  it('possui pelo menos 28 modelos distintos (~70 cartas com cópias) traduzidos em PT, EN e FR', () => {
    expect(DECK_CARD_MODELS.length).toBeGreaterThanOrEqual(28);
    const fullDeck = buildShuffledDeck();
    expect(fullDeck.length).toBeGreaterThanOrEqual(65);

    const ids = new Set<string>([STARTER_CARD.id]);
    for (const model of DECK_CARD_MODELS) {
      expect(ids.has(model.id)).toBe(false);
      ids.add(model.id);
      expect(model.title.pt.length).toBeGreaterThan(0);
      expect(model.title.en.length).toBeGreaterThan(0);
      expect(model.title.fr.length).toBeGreaterThan(0);
      expect(model.desc.pt.length).toBeGreaterThan(0);
      expect(model.desc.en.length).toBeGreaterThan(0);
      expect(model.desc.fr.length).toBeGreaterThan(0);
    }
  });
});

describe('Estação Nebulosa — Fluxo de Ações Simultâneas, Bônus e Fim de Jogo', () => {
  it('fase Explorar: normal compra 2/fica 1 e quem escolheu compra 3/fica 2', () => {
    let room = createNebulosaRoomState('NB01', 'p1', 'Ana', SETTINGS);
    room = addNebulosaPlayer(room, 'p2', 'Beto');
    room = startNebulosaMatch(room, 'p1', SETTINGS, () => 0.3);

    // Ana escolhe Explorar, Beto escolhe Construir
    room = chooseRoundAction(room, 'p1', 'explore');
    expect(room.phase).toBe('choose_action'); // ainda esperando Beto
    room = chooseRoundAction(room, 'p2', 'build');

    // Ações reveladas em ordem fixa: explore -> build (produce e sell puladas!)
    expect(room.activeActions).toEqual(['explore', 'build']);
    expect(room.phase).toBe('explore');

    const ana = room.players.find((p) => p.id === 'p1')!;
    const beto = room.players.find((p) => p.id === 'p2')!;
    expect(ana.pendingExploreCards).toHaveLength(3);
    expect(ana.pendingExploreKeep).toBe(2);
    expect(beto.pendingExploreCards).toHaveLength(2);
    expect(beto.pendingExploreKeep).toBe(1);

    // Ana mantém 2, Beto mantém 1 -> avança automaticamente para Build
    room = confirmExploreSelection(
      room,
      'p1',
      ana.pendingExploreCards.slice(0, 2).map((c) => c.instanceId),
    );
    room = confirmExploreSelection(room, 'p2', [beto.pendingExploreCards[0].instanceId]);

    expect(room.phase).toBe('build');
    expect(room.players.find((p) => p.id === 'p1')!.hand).toHaveLength(6); // 4 + 2
    expect(room.players.find((p) => p.id === 'p2')!.hand).toHaveLength(5); // 4 + 1
  });

  it('fase Construir: paga custo descartando cartas da mão e aplica desconto de -1 para quem escolheu', () => {
    let room = createNebulosaRoomState('NB02', 'p1', 'Ana', SETTINGS);
    room = addNebulosaPlayer(room, 'p2', 'Beto');
    room = startNebulosaMatch(room, 'p1', SETTINGS, () => 0.4);

    // Coloca carta de custo 2 ('prod_plasma') na mão de ambos
    room = {
      ...room,
      players: room.players.map((p) => ({
        ...p,
        hand: [
          { instanceId: `${p.id}-target`, cardId: 'prod_plasma' }, // custo 2
          { instanceId: `${p.id}-pay1`, cardId: 'prod_solar' },
          { instanceId: `${p.id}-pay2`, cardId: 'prod_crystal' },
        ],
      })),
    };

    // Ana escolhe Construir (desconto -1 -> paga 1), Beto escolhe Produzir (paga 2)
    room = chooseRoundAction(room, 'p1', 'build');
    room = chooseRoundAction(room, 'p2', 'produce');
    expect(room.phase).toBe('build');

    const ana = room.players.find((p) => p.id === 'p1')!;
    const beto = room.players.find((p) => p.id === 'p2')!;
    expect(getEffectiveBuildCost(ana, 'prod_plasma')).toBe(1);
    expect(getEffectiveBuildCost(beto, 'prod_plasma')).toBe(2);

    // Ana tenta pagar 2 em vez de 1 -> erro
    expect(() =>
      confirmBuildCard(room, 'p1', 'p1-target', ['p1-pay1', 'p1-pay2']),
    ).toThrow();

    // Ana paga 1 carta e constrói
    room = confirmBuildCard(room, 'p1', 'p1-target', ['p1-pay1']);
    // Beto paga 2 cartas e constrói -> avança para Produzir (automático!) e inicia Rodada 2
    room = confirmBuildCard(room, 'p2', 'p2-target', ['p2-pay1', 'p2-pay2']);

    expect(room.round).toBe(2);
    expect(room.phase).toBe('choose_action');
    // Na fase Produzir automática, as cartas verdes receberam 1 carga e Beto (que escolheu Produzir) comprou +1 carta!
    const anaAfter = room.players.find((p) => p.id === 'p1')!;
    const betoAfter = room.players.find((p) => p.id === 'p2')!;
    expect(anaAfter.station.every((s) => s.hasCargo)).toBe(true);
    expect(betoAfter.station.every((s) => s.hasCargo)).toBe(true);
    expect(betoAfter.hand).toHaveLength(1); // 0 + 1 bônus de Produzir
  });

  it('respeita limite de 1 carga por carta verde e calcula venda + bônus de quem escolheu Vender', () => {
    let room = createNebulosaRoomState('NB03', 'p1', 'Ana', SETTINGS);
    room = addNebulosaPlayer(room, 'p2', 'Beto');
    room = startNebulosaMatch(room, 'p1', SETTINGS, () => 0.2);

    // Ana tem 1 Módulo Inicial (com carga!) + 1 Laboratório (1 carga -> +1⭐ +2 cartas)
    room = {
      ...room,
      players: room.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              station: [
                { instanceId: 'ana-start', cardId: STARTER_CARD.id, hasCargo: true },
                { instanceId: 'ana-lab', cardId: 'comm_lab', hasCargo: false },
              ],
            }
          : p,
      ),
    };

    // Ana escolhe Vender, Beto escolhe Produzir -> ordem: produce -> sell
    room = chooseRoundAction(room, 'p1', 'sell');
    room = chooseRoundAction(room, 'p2', 'produce');

    // Após Produzir automático, Ana ainda tem apenas 1 carga no Módulo Inicial (não acumula 2!)
    expect(room.phase).toBe('sell');
    const anaBeforeSell = room.players.find((p) => p.id === 'p1')!;
    expect(anaBeforeSell.station.filter((s) => s.hasCargo)).toHaveLength(1);

    // Ana vende 1 carga no Laboratório -> +1⭐ base +1⭐ bônus de Vender = +2⭐, e +2 cartas!
    room = executeSellWithCard(room, 'p1', 'ana-lab');
    const anaAfterSell = room.players.find((p) => p.id === 'p1')!;
    expect(anaAfterSell.starTokens).toBe(2);
    expect(anaAfterSell.hand).toHaveLength(6); // 4 + 2
    expect(anaAfterSell.station.filter((s) => s.hasCargo)).toHaveLength(0);
    expect(room.starPool).toBe(24 - 2);
  });

  it('encerra partida ao atingir 8 construções ou reserva zerada e soma bônus dourados', () => {
    let room = createNebulosaRoomState('NB04', 'p1', 'Ana', SETTINGS);
    room = addNebulosaPlayer(room, 'p2', 'Beto');
    room = startNebulosaMatch(room, 'p1', SETTINGS, () => 0.1);

    // Ana tem 7 cartas (3 verdes + 1 roxa + 1 dourada Guilda da Produção + 1 Estação Harmônica + 1 Módulo Inicial)
    // e vai construir a 8ª carta (custo 0: prod_solar)
    room = {
      ...room,
      players: room.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              starTokens: 5,
              hand: [{ instanceId: 'eighth-card', cardId: 'prod_solar' }],
              station: [
                { instanceId: 's1', cardId: STARTER_CARD.id, hasCargo: false }, // verde, 1 vp
                { instanceId: 's2', cardId: 'prod_greenhouse', hasCargo: false }, // verde, 1 vp
                { instanceId: 's3', cardId: 'prod_crystal', hasCargo: false }, // verde, 1 vp
                { instanceId: 's4', cardId: 'comm_dock', hasCargo: false }, // roxo, 1 vp
                { instanceId: 's5', cardId: 'bonus_green_guild', hasCargo: false }, // dourado, 2 vp, +2/verde
                { instanceId: 's6', cardId: 'bonus_harmony', hasCargo: false }, // dourado, 2 vp, +3 se 3 tipos
                { instanceId: 's7', cardId: 'prod_ice', hasCargo: false }, // verde, 1 vp
              ],
            }
          : p,
      ),
    };

    room = chooseRoundAction(room, 'p1', 'build');
    room = chooseRoundAction(room, 'p2', 'build');

    room = confirmBuildCard(room, 'p1', 'eighth-card', []);
    room = skipOrFinishPhase(room, 'p2');

    expect(room.status).toBe('finished');
    const anaFinal = room.players.find((p) => p.id === 'p1')!;
    expect(anaFinal.station).toHaveLength(8);
    // Verdes = 5 (s1, s2, s3, s7, eighth-card) -> Guilda = 5*2 = 10; Harmonia = +3 -> endBonuses = 13
    // cardVp = 1+1+1+1+2+2+1+0 = 9; starTokens = 5 -> total = 9 + 5 + 13 = 27
    const score = calculatePlayerScore(anaFinal);
    expect(score.cardVp).toBe(9);
    expect(score.starTokens).toBe(5);
    expect(score.endBonuses).toBe(13);
    expect(score.total).toBe(27);
    expect(anaFinal.scoreBreakdown?.total).toBe(27);
  });
});
