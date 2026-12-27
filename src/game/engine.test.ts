import { describe, expect, it } from 'vitest';
import { getWordsForLanguage } from '../data/wordBanks';
import { WORDS_PT_BR } from '../data/words';
import { WORDS_EN } from '../data/wordsEn';
import { WORDS_FR } from '../data/wordsFr';
import {
  applyEndTurn,
  applyRevealCard,
  applySubmitClue,
  createInitialRoomState,
  generateRound,
  getActiveTeam,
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

describe('Bancos de palavras (PT-BR, EN, FR)', () => {
  it.each([
    ['PT-BR', WORDS_PT_BR],
    ['EN', WORDS_EN],
    ['FR', WORDS_FR],
  ])('%s possui pelo menos 300 palavras únicas sem repetições', (_label, pool) => {
    expect(pool.length).toBeGreaterThanOrEqual(300);
    const normalized = pool.map((w) => w.trim().toUpperCase());
    const unique = new Set(normalized);
    expect(unique.size).toBe(pool.length);
    for (const word of normalized) {
      expect(word.length).toBeGreaterThan(0);
      expect(word).not.toMatch(/\s/);
    }
  });

  it('sorteia palavras no idioma escolhido nas configurações', () => {
    const enRound = generateRound({
      mode: '2teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
      wordLanguage: 'en',
    });
    const enSet = new Set(getWordsForLanguage('en'));
    expect(enRound.words.every((w) => enSet.has(w))).toBe(true);

    const frRound = generateRound({
      mode: '2teams',
      symmetric3Teams: false,
      suddenDeath3Teams: false,
      wordLanguage: 'fr',
    });
    const frSet = new Set(getWordsForLanguage('fr'));
    expect(frRound.words.every((w) => frSet.has(w))).toBe(true);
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
