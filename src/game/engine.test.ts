import { describe, expect, it } from 'vitest';
import { MULTILINGUAL_WORDS } from '../data/multilingualWords';
import { resolveCardWord } from '../data/wordBanks';
import {
  applyDuetRevealCard,
  applyEndTurn,
  applyRevealCard,
  applySubmitClue,
  applySubmitHiddenBet,
  applyTimeoutTurn,
  calculateMatchScores,
  createInitialRoomState,
  generateDuetRound,
  generateRound,
  getActiveTeam,
  getTimerDurationSeconds,
  mergeScoreboards,
  rotateSpymastersInTeams,
  startNewDuetRoundState,
  startNewRoundState,
  validateClueWord,
} from './engine';
import type { Player, RoomSettings, TeamId } from '../types/game';

function makePlayers(teams: TeamId[]): Player[] {
  const players: Player[] = [];
  teams.forEach((team, idx) => {
    players.push({
      id: `spy-${team}`,
      name: `Espião ${team}`,
      team,
      role: 'spymaster',
      isHost: idx === 0,
      joinedAt: new Date().toISOString(),
    });
    players.push({
      id: `op-${team}`,
      name: `Operativo ${team}`,
      team,
      role: 'operative',
      isHost: false,
      joinedAt: new Date().toISOString(),
    });
  });
  return players;
}

describe('Banco unificado multilíngue (PT-BR, EN, FR)', () => {
  it('possui pelo menos 300 palavras com IDs e traduções únicas sem espaços', () => {
    expect(MULTILINGUAL_WORDS.length).toBeGreaterThanOrEqual(300);

    const ids = new Set<string>();
    const pts = new Set<string>();
    const ens = new Set<string>();
    const frs = new Set<string>();

    for (const entry of MULTILINGUAL_WORDS) {
      expect(entry.id).not.toMatch(/\s/);
      expect(entry.pt).not.toMatch(/\s/);
      expect(entry.en).not.toMatch(/\s/);
      expect(entry.fr).not.toMatch(/\s/);

      ids.add(entry.id);
      pts.add(entry.pt);
      ens.add(entry.en);
      frs.add(entry.fr);
    }

    expect(ids.size).toBe(MULTILINGUAL_WORDS.length);
    expect(pts.size).toBe(MULTILINGUAL_WORDS.length);
    expect(ens.size).toBe(MULTILINGUAL_WORDS.length);
    expect(frs.size).toBe(MULTILINGUAL_WORDS.length);
  });

  it('traduz a mesma carta por ID para PT, EN e FR mantendo sincronia', () => {
    const round = generateRound({
      mode: '2teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
    });

    const firstId = round.words[0];
    const pt = resolveCardWord(firstId, 'pt');
    const en = resolveCardWord(firstId, 'en');
    const fr = resolveCardWord(firstId, 'fr');

    expect(pt.length).toBeGreaterThan(0);
    expect(en.length).toBeGreaterThan(0);
    expect(fr.length).toBeGreaterThan(0);
    expect(resolveCardWord('BANCO', 'en')).toBe('BANK');
    expect(resolveCardWord('BANCO', 'fr')).toBe('BANQUE');
  });
});

describe('Geração de tabuleiro e distribuição de cartas', () => {
  it('Modo 2 equipes gera 25 palavras únicas e distribuição 9/8 + 7 neutras + 1 assassino', () => {
    const round = generateRound({
      mode: '2teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
    });

    expect(round.words).toHaveLength(25);
    expect(new Set(round.words).size).toBe(25);
    expect(round.keyMap).toHaveLength(25);
    expect(round.turnOrder).toHaveLength(2);

    const [first, second] = round.turnOrder;
    expect(round.keyMap.filter((r) => r === first)).toHaveLength(9);
    expect(round.keyMap.filter((r) => r === second)).toHaveLength(8);
    expect(round.keyMap.filter((r) => r === 'neutral')).toHaveLength(7);
    expect(round.keyMap.filter((r) => r === 'assassin')).toHaveLength(1);
    expect(round.remainingCounts[first]).toBe(9);
    expect(round.remainingCounts[second]).toBe(8);
  });

  it('Modo 3 equipes padrão gera 36 palavras únicas e distribuição 10/9/9 + 7 neutras + 1 assassino', () => {
    const round = generateRound({
      mode: '3teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
    });

    expect(round.words).toHaveLength(36);
    expect(new Set(round.words).size).toBe(36);
    expect(round.keyMap).toHaveLength(36);
    expect(round.turnOrder).toHaveLength(3);

    const [first, second, third] = round.turnOrder;
    expect(round.keyMap.filter((r) => r === first)).toHaveLength(10);
    expect(round.keyMap.filter((r) => r === second)).toHaveLength(9);
    expect(round.keyMap.filter((r) => r === third)).toHaveLength(9);
    expect(round.keyMap.filter((r) => r === 'neutral')).toHaveLength(7);
    expect(round.keyMap.filter((r) => r === 'assassin')).toHaveLength(1);
  });

  it('Modo 3 equipes simétrico gera 36 palavras únicas e distribuição 9/9/9 + 8 neutras + 1 assassino', () => {
    const round = generateRound({
      mode: '3teams',
      symmetric3Teams: true,
      suddenDeath3Teams: false,
    });

    const [first, second, third] = round.turnOrder;
    expect(round.keyMap.filter((r) => r === first)).toHaveLength(9);
    expect(round.keyMap.filter((r) => r === second)).toHaveLength(9);
    expect(round.keyMap.filter((r) => r === third)).toHaveLength(9);
    expect(round.keyMap.filter((r) => r === 'neutral')).toHaveLength(8);
    expect(round.keyMap.filter((r) => r === 'assassin')).toHaveLength(1);
  });
});

describe('Fluxo de turno, dicas e assassino', () => {
  it('valida dicas de apenas 1 palavra sem espaços', () => {
    expect(validateClueWord('oceano')).toEqual({ ok: true, word: 'OCEANO' });
    expect(validateClueWord('mar azul').ok).toBe(false);
    expect(validateClueWord('   ').ok).toBe(false);
  });

  it('mantém fullKeyMap nulo enquanto a partida está em andamento e só revela ao terminar', () => {
    const settings: RoomSettings = {
      mode: '2teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
    };
    const players = makePlayers(['red', 'blue']);
    const lobby = {
      ...createInitialRoomState('K7M4', players[0], settings),
      players,
    };

    const { publicState, keyMap } = startNewRoundState(lobby, settings);
    expect(publicState.fullKeyMap).toBeNull();

    const active = getActiveTeam(publicState);
    const afterClue = applySubmitClue(publicState, `spy-${active}`, 'agua', 2);
    expect(afterClue.phase).toBe('operative');
    expect(afterClue.guessesRemaining).toBe(3); // N + 1

    // Acerta carta da própria equipe -> continua jogando com 2 palpites restantes
    const ownIdx = keyMap.findIndex((r) => r === active);
    const afterOwn = applyRevealCard(afterClue, keyMap, `op-${active}`, ownIdx);
    expect(afterOwn.phase).toBe('operative');
    expect(afterOwn.guessesRemaining).toBe(2);
    expect(afterOwn.fullKeyMap).toBeNull();

    // Encerra turno manualmente -> passa para a outra equipe
    const afterEnd = applyEndTurn(afterOwn, `op-${active}`);
    expect(afterEnd.phase).toBe('spymaster');
    expect(getActiveTeam(afterEnd)).not.toBe(active);

    // Segunda equipe dá dica e acerta o assassino -> primeira equipe vence e mapa completo abre
    const secondTeam = getActiveTeam(afterEnd);
    const afterClue2 = applySubmitClue(afterEnd, `spy-${secondTeam}`, 'perigo', null);
    expect(afterClue2.guessesRemaining).toBeNull();

    const assassinIdx = keyMap.findIndex((r) => r === 'assassin');
    const afterAssassin = applyRevealCard(afterClue2, keyMap, `op-${secondTeam}`, assassinIdx);
    expect(afterAssassin.status).toBe('finished');
    expect(afterAssassin.outcome?.winners).toEqual([active]);
    expect(afterAssassin.fullKeyMap).toEqual(keyMap);
  });

  it('no modo 3 equipes sem morte súbita, assassino elimina apenas a equipe e jogo continua entre as 2 restantes', () => {
    const settings: RoomSettings = {
      mode: '3teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
    };
    const players = makePlayers(['red', 'blue', 'green']);
    const lobby = {
      ...createInitialRoomState('T3M9', players[0], settings),
      players,
    };

    const { publicState, keyMap } = startNewRoundState(lobby, settings);
    const first = getActiveTeam(publicState);
    const afterClue = applySubmitClue(publicState, `spy-${first}`, 'risco', 1);
    const assassinIdx = keyMap.findIndex((r) => r === 'assassin');
    const afterAssassin = applyRevealCard(afterClue, keyMap, `op-${first}`, assassinIdx);

    expect(afterAssassin.status).toBe('playing');
    expect(afterAssassin.eliminatedTeams).toEqual([first]);
    expect(afterAssassin.fullKeyMap).toBeNull();
    expect(getActiveTeam(afterAssassin)).not.toBe(first);
  });

  it('no modo 3 equipes COM morte súbita, assassino encerra a partida imediatamente', () => {
    const settings: RoomSettings = {
      mode: '3teams',
      symmetric3Teams: true,
      suddenDeath3Teams: true,
    };
    const players = makePlayers(['red', 'blue', 'green']);
    const lobby = {
      ...createInitialRoomState('S3D2', players[0], settings),
      players,
    };

    const { publicState, keyMap } = startNewRoundState(lobby, settings);
    const first = getActiveTeam(publicState);
    const afterClue = applySubmitClue(publicState, `spy-${first}`, 'risco', 1);
    const assassinIdx = keyMap.findIndex((r) => r === 'assassin');
    const afterAssassin = applyRevealCard(afterClue, keyMap, `op-${first}`, assassinIdx);

    expect(afterAssassin.status).toBe('finished');
    expect(afterAssassin.outcome?.reason).toBe('assassin_sudden_death');
    expect(afterAssassin.fullKeyMap).toEqual(keyMap);
  });
});

describe('Apostas escondidas e calculateMatchScores', () => {
  it('calcula corretamente acerto normal, aposta certa, aposta errada (ponto ao espião), assassino e bônus de vitória', () => {
    const settings: RoomSettings = {
      mode: '2teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
    };
    const players = makePlayers(['red', 'blue']);
    const lobby = {
      ...createInitialRoomState('SC01', players[0], settings),
      players,
    };

    const { publicState, keyMap } = startNewRoundState(lobby, settings);
    const active = getActiveTeam(publicState);
    const waiting: TeamId = active === 'red' ? 'blue' : 'red';

    // Espião da equipe ativa envia dica com número 2
    const afterClue = applySubmitClue(publicState, `spy-${active}`, 'natureza', 2);

    // Encontra 1 carta certa da equipe ativa, 1 neutra (para aposta errada) e o assassino
    const ownCardIdx = keyMap.findIndex((r) => r === active);
    const neutralCardIdx = keyMap.findIndex((r) => r === 'neutral');
    const assassinIdx = keyMap.findIndex((r) => r === 'assassin');

    // Espião em espera NÃO pode apostar
    expect(() => applySubmitHiddenBet(afterClue, `spy-${waiting}`, [ownCardIdx])).toThrow();
    // Operativo da equipe ativa NÃO pode apostar
    expect(() => applySubmitHiddenBet(afterClue, `op-${active}`, [ownCardIdx])).toThrow();

    // Operativo da equipe em espera aposta em 2 cartas: 1 certa (ownCardIdx) e 1 errada (neutralCardIdx)
    const afterBet = applySubmitHiddenBet(afterClue, `op-${waiting}`, [ownCardIdx, neutralCardIdx]);
    expect(afterBet.hiddenBets).toHaveLength(1);

    // Não pode apostar novamente na mesma dica
    expect(() => applySubmitHiddenBet(afterBet, `op-${waiting}`, [ownCardIdx])).toThrow();

    // Equipe ativa acerta a própria carta -> +1 op ativo, +1 espião ativo
    const afterOwnHit = applyRevealCard(afterBet, keyMap, `op-${active}`, ownCardIdx);
    // Equipe ativa acerta o assassino -> -2 op ativo, -1 espião ativo, e equipe em espera vence (+3 bônus)
    const finished = applyRevealCard(afterOwnHit, keyMap, `op-${active}`, assassinIdx);

    expect(finished.status).toBe('finished');
    expect(finished.outcome?.winners).toEqual([waiting]);

    const scores = calculateMatchScores(finished);

    // Operativo da equipe ativa: +1 (acerto) -2 (assassino) = -1
    expect(scores[`op-${active}`].operativePoints).toBe(-1);
    expect(scores[`op-${active}`].victoryBonus).toBe(0);
    expect(scores[`op-${active}`].totalPoints).toBe(-1);

    // Espião da equipe ativa: +1 (acerto na dica) +1 (despiste na aposta errada do adversário) -1 (assassino) = +1
    expect(scores[`spy-${active}`].spymasterPoints).toBe(1);
    expect(scores[`spy-${active}`].breakdown.spyClueHits).toBe(1);
    expect(scores[`spy-${active}`].breakdown.spyDecoyPoints).toBe(1);
    expect(scores[`spy-${active}`].breakdown.assassinSpy).toBe(1);
    expect(scores[`spy-${active}`].totalPoints).toBe(1);

    // Operativo da equipe em espera (vencedora): +1 (aposta certa) +3 (vitória) = +4
    expect(scores[`op-${waiting}`].operativePoints).toBe(1);
    expect(scores[`op-${waiting}`].breakdown.hiddenBetHits).toBe(1);
    expect(scores[`op-${waiting}`].victoryBonus).toBe(3);
    expect(scores[`op-${waiting}`].totalPoints).toBe(4);

    // Espião da equipe em espera (vencedora): 0 + 3 (vitória) = +3
    expect(scores[`spy-${waiting}`].victoryBonus).toBe(3);
    expect(scores[`spy-${waiting}`].totalPoints).toBe(3);

    // Acumulado de sala (mergeScoreboards) soma rodadas corretamente
    const merged = mergeScoreboards(scores, scores);
    expect(merged[`op-${waiting}`].totalPoints).toBe(8);
    expect(merged[`spy-${active}`].spymasterPoints).toBe(2);
  });

  it('trava novas apostas escondidas assim que a equipe ativa revela a primeira carta do turno', () => {
    const settings: RoomSettings = {
      mode: '2teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
    };
    const players = makePlayers(['red', 'blue']);
    const lobby = {
      ...createInitialRoomState('SC02', players[0], settings),
      players,
    };

    const { publicState, keyMap } = startNewRoundState(lobby, settings);
    const active = getActiveTeam(publicState);
    const waiting: TeamId = active === 'red' ? 'blue' : 'red';

    const afterClue = applySubmitClue(publicState, `spy-${active}`, 'tempo', 2);
    const ownCardIdx = keyMap.findIndex((r) => r === active);
    const otherUnrevealedIdx = keyMap.findIndex((_r, i) => i !== ownCardIdx);

    const afterReveal = applyRevealCard(afterClue, keyMap, `op-${active}`, ownCardIdx);
    expect(afterReveal.turnCardsRevealedCount).toBe(1);
    expect(() => applySubmitHiddenBet(afterReveal, `op-${waiting}`, [otherUnrevealedIdx])).toThrow();
  });
});

describe('Rotação de Espião Mestre, Timer e Timeout idempotente', () => {
  it('inverte papéis mantendo exatamente as mesmas equipes e 1 Espião por equipe', () => {
    const players = makePlayers(['red', 'blue']);
    const rotated = rotateSpymastersInTeams(players, '2teams');

    for (const team of ['red', 'blue'] as TeamId[]) {
      const members = rotated.filter((p) => p.team === team);
      expect(members).toHaveLength(2);
      expect(members.filter((p) => p.role === 'spymaster')).toHaveLength(1);
      // O antigo espião virou operativo e o antigo operativo virou espião
      expect(rotated.find((p) => p.id === `spy-${team}`)?.role).toBe('operative');
      expect(rotated.find((p) => p.id === `op-${team}`)?.role).toBe('spymaster');
    }
  });

  it('calcula durações corretas para presets normal, rápido e desligado', () => {
    expect(getTimerDurationSeconds('off', 'spymaster', 0)).toBeNull();
    expect(getTimerDurationSeconds('normal', 'spymaster', 0)).toBe(150);
    expect(getTimerDurationSeconds('normal', 'spymaster', 1)).toBe(90);
    expect(getTimerDurationSeconds('normal', 'operative', 0)).toBe(60);
    expect(getTimerDurationSeconds('fast', 'spymaster', 0)).toBe(90);
    expect(getTimerDurationSeconds('fast', 'spymaster', 2)).toBe(60);
    expect(getTimerDurationSeconds('fast', 'operative', 1)).toBe(45);
  });

  it('passa o turno no timeout de forma idempotente e registra lastAction', () => {
    const settings: RoomSettings = {
      mode: '2teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
      timerPreset: 'fast',
    };
    const players = makePlayers(['red', 'blue']);
    const lobby = {
      ...createInitialRoomState('TM01', players[0], settings),
      players,
    };

    const { publicState } = startNewRoundState(lobby, settings);
    const firstTeam = getActiveTeam(publicState);
    expect(publicState.turnEndsAt).toBeTruthy();

    const expiredAt = Date.parse(publicState.turnEndsAt!) + 1000;
    const afterTimeout = applyTimeoutTurn(publicState, publicState.turnEndsAt!, expiredAt);

    expect(getActiveTeam(afterTimeout)).not.toBe(firstTeam);
    expect(afterTimeout.phase).toBe('spymaster');
    expect(afterTimeout.lastAction?.type).toBe('turn_timeout');

    // Chamada repetida com o mesmo expectedTurnEndsAt não pula 2 vezes (idempotente)
    const secondCall = applyTimeoutTurn(afterTimeout, publicState.turnEndsAt!, expiredAt + 500);
    expect(secondCall).toBe(afterTimeout);
  });
});

describe('Modo Dupla (2 Jogadores — Cooperativo / Codenames: Duet)', () => {
  it('gera distribuição exata de 25 cartas (9 verdes / 3 assassinos / 13 neutras por lado e 15 verdes únicas)', () => {
    const round = generateDuetRound();

    expect(round.words).toHaveLength(25);
    expect(new Set(round.words).size).toBe(25);
    expect(round.sideA).toHaveLength(25);
    expect(round.sideB).toHaveLength(25);

    expect(round.sideA.filter((r) => r === 'green')).toHaveLength(9);
    expect(round.sideA.filter((r) => r === 'assassin')).toHaveLength(3);
    expect(round.sideA.filter((r) => r === 'neutral')).toHaveLength(13);

    expect(round.sideB.filter((r) => r === 'green')).toHaveLength(9);
    expect(round.sideB.filter((r) => r === 'assassin')).toHaveLength(3);
    expect(round.sideB.filter((r) => r === 'neutral')).toHaveLength(13);

    // Verifica exatamente as 9 combinações (A, B)
    const pairCounts: Record<string, number> = {};
    let uniqueGreens = 0;
    for (let i = 0; i < 25; i++) {
      const key = `${round.sideA[i]}-${round.sideB[i]}`;
      pairCounts[key] = (pairCounts[key] ?? 0) + 1;
      if (round.sideA[i] === 'green' || round.sideB[i] === 'green') {
        uniqueGreens++;
      }
    }

    expect(uniqueGreens).toBe(15);
    expect(pairCounts['green-green']).toBe(3);
    expect(pairCounts['green-neutral']).toBe(5);
    expect(pairCounts['neutral-green']).toBe(5);
    expect(pairCounts['green-assassin']).toBe(1);
    expect(pairCounts['assassin-green']).toBe(1);
    expect(pairCounts['assassin-assassin']).toBe(1);
    expect(pairCounts['assassin-neutral']).toBe(1);
    expect(pairCounts['neutral-assassin']).toBe(1);
    expect(pairCounts['neutral-neutral']).toBe(7);
  });

  it('permite erro neutro sem travar a carta para o outro lado, derrota no assassino/turnos e vitória em 15 verdes', () => {
    const settings: RoomSettings = {
      mode: 'duet',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
      duetMaxTurns: 9,
    };
    const playerA: Player = {
      id: 'p-a',
      name: 'Ana',
      team: 'green',
      role: 'operative',
      duetSide: 'A',
      isHost: true,
      joinedAt: new Date().toISOString(),
    };
    const playerB: Player = {
      id: 'p-b',
      name: 'Beto',
      team: 'green',
      role: 'operative',
      duetSide: 'B',
      isHost: false,
      joinedAt: new Date().toISOString(),
    };

    const lobby = {
      ...createInitialRoomState('DU01', playerA, settings),
      players: [playerA, playerB],
    };

    const { publicState, sideA, sideB } = startNewDuetRoundState(lobby, settings);
    expect(publicState.duetActiveClueSide).toBe('A');
    expect(publicState.duetTurnsRemaining).toBe(9);
    expect(publicState.duetWordsRemaining).toBe(15);
    expect(publicState.duetFullMaps).toBeNull();

    // A dá dica -> B chuta uma carta que é neutra em A mas verde em B!
    const neutralInAButGreenInB = sideA.findIndex((r, i) => r === 'neutral' && sideB[i] === 'green');
    expect(neutralInAButGreenInB).toBeGreaterThanOrEqual(0);

    const duetMaps = { sideA, sideB };
    const afterClueA = applySubmitClue(publicState, 'p-a', 'teste', 2);
    const afterNeutralMiss = applyDuetRevealCard(afterClueA, duetMaps, 'p-b', neutralInAButGreenInB);

    // Carta NÃO foi revelada permanentemente; recebeu marca neutra do lado A; consumiu 1 turno e passou a vez para B
    expect(afterNeutralMiss.revealed[String(neutralInAButGreenInB)]).toBeUndefined();
    expect(afterNeutralMiss.duetNeutralMarks?.[String(neutralInAButGreenInB)]).toEqual(['A']);
    expect(afterNeutralMiss.duetTurnsRemaining).toBe(8);
    expect(afterNeutralMiss.duetActiveClueSide).toBe('B');

    // Agora B dá dica e A acerta aquela MESMA carta (que é verde no mapa B!)
    const afterClueB = applySubmitClue(afterNeutralMiss, 'p-b', 'verde', 2);
    const afterGreenHit = applyDuetRevealCard(afterClueB, duetMaps, 'p-a', neutralInAButGreenInB);
    expect(afterGreenHit.revealed[String(neutralInAButGreenInB)]?.role).toBe('green');
    expect(afterGreenHit.duetWordsRemaining).toBe(14);
    expect(afterGreenHit.status).toBe('playing');

    // Se A acertar um assassino do mapa B -> derrota imediata e revela os 2 mapas
    const assassinInB = sideB.findIndex((r) => r === 'assassin');
    const afterAssassin = applyDuetRevealCard(afterGreenHit, duetMaps, 'p-a', assassinInB);
    expect(afterAssassin.status).toBe('finished');
    expect(afterAssassin.outcome?.reason).toBe('assassin_elimination');
    expect(afterAssassin.outcome?.winners).toEqual([]);
    expect(afterAssassin.duetFullMaps).toEqual({ sideA, sideB });

    // Se acabar os turnos -> derrota por duet_out_of_turns
    const lastTurnState = { ...afterClueB, duetTurnsRemaining: 1 };
    const afterOutOfTurns = applyEndTurn(lastTurnState, 'p-a', duetMaps);
    expect(afterOutOfTurns.status).toBe('finished');
    expect(afterOutOfTurns.outcome?.reason).toBe('duet_out_of_turns');
    expect(afterOutOfTurns.outcome?.winners).toEqual([]);

    // Vitória ao encontrar a última das 15 palavras verdes
    const almostWonState = { ...afterClueB, duetWordsRemaining: 1 };
    const anyGreenInB = sideB.findIndex((r, i) => r === 'green' && !almostWonState.revealed[String(i)]);
    const afterVictory = applyDuetRevealCard(almostWonState, duetMaps, 'p-a', anyGreenInB);
    expect(afterVictory.status).toBe('finished');
    expect(afterVictory.outcome?.reason).toBe('all_words_found');
    expect(afterVictory.outcome?.winners).toEqual(['green']);
    expect(afterVictory.duetFullMaps).toEqual({ sideA, sideB });
  });

  it('pula a vez de quem já tem 0 cartas verdes não reveladas no próprio mapa (mantendo a vez no Lado B)', () => {
    const settings: RoomSettings = {
      mode: 'duet',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
      duetMaxTurns: 9,
      timerPreset: 'fast',
    };
    const playerA: Player = {
      id: 'p-a',
      name: 'Ana',
      team: 'green',
      role: 'operative',
      duetSide: 'A',
      isHost: true,
      joinedAt: new Date().toISOString(),
    };
    const playerB: Player = {
      id: 'p-b',
      name: 'Beto',
      team: 'green',
      role: 'operative',
      duetSide: 'B',
      isHost: false,
      joinedAt: new Date().toISOString(),
    };

    const lobby = {
      ...createInitialRoomState('DU02', playerA, settings),
      players: [playerA, playerB],
    };

    const { publicState, sideA, sideB } = startNewDuetRoundState(lobby, settings);
    const duetMaps = { sideA, sideB };

    // Escolhe 1 carta que é verde APENAS no Lado B (15ª palavra restante)
    const lastGreenOnlyInB = sideB.findIndex((r, i) => r === 'green' && sideA[i] !== 'green');
    expect(lastGreenOnlyInB).toBeGreaterThanOrEqual(0);

    // Marca todas as outras 14 cartas verdes (incluindo TODAS as 9 do Lado A!) como já reveladas
    const revealedAllExceptLastB: typeof publicState.revealed = {};
    for (let i = 0; i < 25; i++) {
      if (i !== lastGreenOnlyInB && (sideA[i] === 'green' || sideB[i] === 'green')) {
        revealedAllExceptLastB[String(i)] = {
          index: i,
          role: 'green',
          revealedBy: 'Ana',
          revealedById: 'p-a',
          revealedByTeam: 'green',
          revealedAt: new Date().toISOString(),
        };
      }
    }

    const baseState = {
      ...publicState,
      revealed: revealedAllExceptLastB,
      duetWordsRemaining: 1,
      duetTurnsRemaining: 4,
      duetActiveClueSide: 'B' as const,
      phase: 'spymaster' as const,
    };

    // 1) B dá dica -> A encerra turno manualmente -> como Lado A tem 0 verdes, a vez CONTINUA com B!
    const afterClueB1 = applySubmitClue(baseState, 'p-b', 'ultima', 1);
    const afterEndTurn = applyEndTurn(afterClueB1, 'p-a', duetMaps);
    expect(afterEndTurn.duetActiveClueSide).toBe('B');
    expect(afterEndTurn.duetTurnsRemaining).toBe(3);

    // 2) B dá dica -> A chuta uma neutra no mapa B -> Lado A tem 0 verdes, vez CONTINUA com B!
    const neutralInB = sideB.findIndex((r, i) => r === 'neutral' && !revealedAllExceptLastB[String(i)]);
    const afterClueB2 = applySubmitClue(afterEndTurn, 'p-b', 'tenta', 1);
    const afterNeutralMiss = applyDuetRevealCard(afterClueB2, duetMaps, 'p-a', neutralInB);
    expect(afterNeutralMiss.duetActiveClueSide).toBe('B');
    expect(afterNeutralMiss.duetTurnsRemaining).toBe(2);

    // 3) Timeout no turno de B -> Lado A tem 0 verdes, vez CONTINUA com B!
    const expiredAt = Date.parse(afterNeutralMiss.turnEndsAt!) + 1000;
    const afterTimeout = applyTimeoutTurn(afterNeutralMiss, afterNeutralMiss.turnEndsAt!, expiredAt, duetMaps);
    expect(afterTimeout.duetActiveClueSide).toBe('B');
    expect(afterTimeout.duetTurnsRemaining).toBe(1);
  });
});
