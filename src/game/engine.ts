import { getWordsForLanguage } from '../data/wordBanks';
import type {
  CardRole,
  Clue,
  ClueCount,
  GameMode,
  GameOutcome,
  Player,
  PublicRoomState,
  RoomSettings,
  TeamId,
} from '../types/game';
import { getTeamLabel } from './theme';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 4): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getTeamsForMode(mode: GameMode): TeamId[] {
  return mode === '3teams' ? ['red', 'blue', 'green'] : ['red', 'blue'];
}

export function getBoardSize(mode: GameMode): number {
  return mode === '3teams' ? 36 : 25;
}

export function getGridDimension(mode: GameMode): 5 | 6 {
  return mode === '3teams' ? 6 : 5;
}

export interface GeneratedRound {
  words: string[];
  keyMap: CardRole[];
  turnOrder: TeamId[];
  remainingCounts: Partial<Record<TeamId, number>>;
}

/**
 * Gera um tabuleiro completo (25 ou 36 palavras sem repetição) e o mapa secreto de papéis
 * seguindo rigorosamente as regras de 2 equipes e 3 equipes (padrão ou simétrico).
 */
export function generateRound(settings: RoomSettings): GeneratedRound {
  const teams = getTeamsForMode(settings.mode);
  const turnOrder = shuffleArray(teams);
  const boardSize = getBoardSize(settings.mode);

  const pool = getWordsForLanguage(settings.wordLanguage ?? 'pt');
  const uniquePool = Array.from(new Set(pool));
  if (uniquePool.length < boardSize) {
    throw new Error(`Banco de palavras insuficiente: precisa de ${boardSize}, possui ${uniquePool.length}.`);
  }

  const words = shuffleArray(uniquePool).slice(0, boardSize);
  const remainingCounts: Partial<Record<TeamId, number>> = {};
  const roles: CardRole[] = [];

  if (settings.mode === '2teams') {
    // 1ª equipe: 9, 2ª equipe: 8, 7 neutras, 1 assassino = 25
    const [first, second] = turnOrder;
    remainingCounts[first] = 9;
    remainingCounts[second] = 8;
    roles.push(
      ...Array<CardRole>(9).fill(first),
      ...Array<CardRole>(8).fill(second),
      ...Array<CardRole>(7).fill('neutral'),
      'assassin',
    );
  } else {
    const [first, second, third] = turnOrder;
    if (settings.symmetric3Teams) {
      // Simétrico: 9 / 9 / 9 + 8 neutras + 1 assassino = 36
      remainingCounts[first] = 9;
      remainingCounts[second] = 9;
      remainingCounts[third] = 9;
      roles.push(
        ...Array<CardRole>(9).fill(first),
        ...Array<CardRole>(9).fill(second),
        ...Array<CardRole>(9).fill(third),
        ...Array<CardRole>(8).fill('neutral'),
        'assassin',
      );
    } else {
      // Padrão 3 equipes: 10 / 9 / 9 + 7 neutras + 1 assassino = 36
      remainingCounts[first] = 10;
      remainingCounts[second] = 9;
      remainingCounts[third] = 9;
      roles.push(
        ...Array<CardRole>(10).fill(first),
        ...Array<CardRole>(9).fill(second),
        ...Array<CardRole>(9).fill(third),
        ...Array<CardRole>(7).fill('neutral'),
        'assassin',
      );
    }
  }

  const keyMap = shuffleArray(roles);
  return { words, keyMap, turnOrder, remainingCounts };
}

export function getActiveTeam(room: PublicRoomState): TeamId {
  return room.turnOrder[room.currentTurnIndex] ?? 'red';
}

export function getNextActiveTurnIndex(
  turnOrder: TeamId[],
  currentIndex: number,
  eliminatedTeams: TeamId[],
): number {
  const total = turnOrder.length;
  for (let step = 1; step <= total; step++) {
    const candidate = (currentIndex + step) % total;
    if (!eliminatedTeams.includes(turnOrder[candidate])) {
      return candidate;
    }
  }
  return currentIndex;
}

export function validateClueWord(raw: string): { ok: true; word: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Digite uma palavra para a dica.' };
  }
  if (/\s/.test(trimmed)) {
    return { ok: false, error: 'A dica deve ter apenas 1 palavra, sem espaços.' };
  }
  if (trimmed.length > 28) {
    return { ok: false, error: 'Palavra muito longa (máximo 28 caracteres).' };
  }
  return { ok: true, word: trimmed.toUpperCase() };
}

export function getInitialGuessesForClue(count: ClueCount): number | null {
  // Dica 0 ou ilimitado (null) permite palpites ilimitados até errar ou encerrar turno
  if (count === null || count === 0) {
    return null;
  }
  return count + 1;
}

export function applySubmitClue(
  room: PublicRoomState,
  playerId: string,
  rawWord: string,
  count: ClueCount,
): PublicRoomState {
  if (room.status !== 'playing') {
    throw new Error('A partida não está em andamento.');
  }
  if (room.phase !== 'spymaster') {
    throw new Error('Não é a fase de dica do Espião Mestre.');
  }

  const player = room.players.find((p) => p.id === playerId);
  const activeTeam = getActiveTeam(room);
  if (!player || player.role !== 'spymaster' || player.team !== activeTeam) {
    throw new Error('Apenas o Espião Mestre da equipe da vez pode enviar uma dica.');
  }

  const validated = validateClueWord(rawWord);
  if (!validated.ok) {
    throw new Error(validated.error);
  }

  if (count !== null && (!Number.isInteger(count) || count < 0 || count > 9)) {
    throw new Error('Número da dica inválido (use 0 a 9 ou ilimitado).');
  }

  const clue: Clue = {
    id: generateId(),
    team: activeTeam,
    word: validated.word,
    count,
    givenBy: player.name,
    createdAt: new Date().toISOString(),
  };

  return {
    ...room,
    phase: 'operative',
    currentClue: clue,
    guessesRemaining: getInitialGuessesForClue(count),
    clueHistory: [clue, ...room.clueHistory],
    updatedAt: new Date().toISOString(),
  };
}

export function applyEndTurn(room: PublicRoomState, playerId: string): PublicRoomState {
  if (room.status !== 'playing' || room.phase !== 'operative') {
    throw new Error('Só é possível encerrar o turno durante a fase dos Operativos.');
  }

  const player = room.players.find((p) => p.id === playerId);
  const activeTeam = getActiveTeam(room);
  if (!player || player.role !== 'operative' || player.team !== activeTeam) {
    throw new Error('Apenas um Operativo da equipe da vez pode encerrar o turno.');
  }

  const nextIndex = getNextActiveTurnIndex(room.turnOrder, room.currentTurnIndex, room.eliminatedTeams);

  return {
    ...room,
    currentTurnIndex: nextIndex,
    phase: 'spymaster',
    currentClue: null,
    guessesRemaining: null,
    updatedAt: new Date().toISOString(),
  };
}

export function applyRevealCard(
  room: PublicRoomState,
  keyMap: CardRole[],
  playerId: string,
  cardIndex: number,
): PublicRoomState {
  if (room.status !== 'playing') {
    throw new Error('A partida não está em andamento.');
  }
  if (room.phase !== 'operative') {
    throw new Error('Aguarde a dica do Espião Mestre antes de tocar nas cartas.');
  }

  const player = room.players.find((p) => p.id === playerId);
  const activeTeam = getActiveTeam(room);
  if (!player || player.role !== 'operative' || player.team !== activeTeam) {
    throw new Error('Apenas um Operativo da equipe da vez pode revelar cartas.');
  }

  if (cardIndex < 0 || cardIndex >= room.words.length || cardIndex >= keyMap.length) {
    throw new Error('Carta inválida.');
  }

  const key = String(cardIndex);
  if (room.revealed[key]) {
    throw new Error('Esta carta já foi revelada.');
  }

  const cardRole = keyMap[cardIndex];
  const now = new Date().toISOString();

  const revealed = {
    ...room.revealed,
    [key]: {
      index: cardIndex,
      role: cardRole,
      revealedBy: player.name,
      revealedByTeam: activeTeam,
      revealedAt: now,
    },
  };

  const remainingCounts = { ...room.remainingCounts };
  if (cardRole === 'red' || cardRole === 'blue' || cardRole === 'green') {
    const prev = remainingCounts[cardRole] ?? 0;
    remainingCounts[cardRole] = Math.max(0, prev - 1);
  }

  // 1) Assassino revelado
  if (cardRole === 'assassin') {
    const eliminatedTeams = room.eliminatedTeams.includes(activeTeam)
      ? room.eliminatedTeams
      : [...room.eliminatedTeams, activeTeam];

    const survivingTeams = room.turnOrder.filter((t) => !eliminatedTeams.includes(t));

    // Modo 2 equipes ou restou apenas 1 equipe sobrevivente
    if (room.settings.mode === '2teams' || survivingTeams.length <= 1) {
      const winners = survivingTeams;
      const outcome: GameOutcome = {
        winners,
        reason: 'assassin_elimination',
        triggeredByTeam: activeTeam,
        summary:
          winners.length === 1
            ? `${getTeamLabel(activeTeam)} revelou o Assassino! ${getTeamLabel(winners[0])} venceu a partida.`
            : `${getTeamLabel(activeTeam)} revelou o Assassino!`,
      };
      return {
        ...room,
        status: 'finished',
        revealed,
        remainingCounts,
        eliminatedTeams,
        currentClue: null,
        guessesRemaining: null,
        outcome,
        fullKeyMap: [...keyMap],
        updatedAt: now,
      };
    }

    // Modo 3 equipes com Morte Súbita ligada
    if (room.settings.suddenDeath3Teams) {
      // Vence quem tiver menos palavras restantes entre as sobreviventes (ou empate)
      const minRemaining = Math.min(...survivingTeams.map((t) => remainingCounts[t] ?? 99));
      const winners = survivingTeams.filter((t) => (remainingCounts[t] ?? 99) === minRemaining);
      const outcome: GameOutcome = {
        winners,
        reason: 'assassin_sudden_death',
        triggeredByTeam: activeTeam,
        summary:
          winners.length === 1
            ? `Morte súbita! ${getTeamLabel(activeTeam)} revelou o Assassino. ${getTeamLabel(winners[0])} venceu com menos palavras restantes.`
            : `Morte súbita! ${getTeamLabel(activeTeam)} revelou o Assassino. Empate entre ${winners.map(getTeamLabel).join(' e ')}.`,
      };
      return {
        ...room,
        status: 'finished',
        revealed,
        remainingCounts,
        eliminatedTeams,
        currentClue: null,
        guessesRemaining: null,
        outcome,
        fullKeyMap: [...keyMap],
        updatedAt: now,
      };
    }

    // Modo 3 equipes padrão: elimina a equipe e continua entre as 2 restantes
    const nextIndex = getNextActiveTurnIndex(room.turnOrder, room.currentTurnIndex, eliminatedTeams);
    return {
      ...room,
      revealed,
      remainingCounts,
      eliminatedTeams,
      currentTurnIndex: nextIndex,
      phase: 'spymaster',
      currentClue: null,
      guessesRemaining: null,
      updatedAt: now,
    };
  }

  // 2) Verifica se alguma equipe NÃO eliminada completou todas as palavras
  if (cardRole === 'red' || cardRole === 'blue' || cardRole === 'green') {
    if (!room.eliminatedTeams.includes(cardRole) && (remainingCounts[cardRole] ?? 0) === 0) {
      const outcome: GameOutcome = {
        winners: [cardRole],
        reason: 'all_words_found',
        triggeredByTeam: activeTeam,
        summary: `${getTeamLabel(cardRole)} revelou todas as suas palavras e venceu!`,
      };
      return {
        ...room,
        status: 'finished',
        revealed,
        remainingCounts,
        currentClue: null,
        guessesRemaining: null,
        outcome,
        fullKeyMap: [...keyMap],
        updatedAt: now,
      };
    }
  }

  // 3) Acertou carta da própria equipe
  if (cardRole === activeTeam) {
    const nextGuesses = room.guessesRemaining === null ? null : room.guessesRemaining - 1;
    if (nextGuesses !== null && nextGuesses <= 0) {
      const nextIndex = getNextActiveTurnIndex(room.turnOrder, room.currentTurnIndex, room.eliminatedTeams);
      return {
        ...room,
        revealed,
        remainingCounts,
        currentTurnIndex: nextIndex,
        phase: 'spymaster',
        currentClue: null,
        guessesRemaining: null,
        updatedAt: now,
      };
    }

    return {
      ...room,
      revealed,
      remainingCounts,
      guessesRemaining: nextGuesses,
      updatedAt: now,
    };
  }

  // 4) Carta neutra ou de outra equipe: encerra turno automaticamente
  const nextIndex = getNextActiveTurnIndex(room.turnOrder, room.currentTurnIndex, room.eliminatedTeams);
  return {
    ...room,
    revealed,
    remainingCounts,
    currentTurnIndex: nextIndex,
    phase: 'spymaster',
    currentClue: null,
    guessesRemaining: null,
    updatedAt: now,
  };
}

/**
 * Embaralha jogadores entre as equipes disponíveis e designa 1 Espião Mestre por equipe
 * (quando houver jogadores suficientes), deixando os demais como Operativos.
 */
export function shufflePlayersIntoTeams(players: Player[], mode: GameMode): Player[] {
  const teams = getTeamsForMode(mode);
  const shuffled = shuffleArray(players);
  const spymasterAssigned = new Set<TeamId>();

  return shuffled.map((player, index) => {
    const team = teams[index % teams.length];
    const role = spymasterAssigned.has(team) ? 'operative' : 'spymaster';
    spymasterAssigned.add(team);
    return {
      ...player,
      team,
      role,
    };
  });
}

export function createInitialRoomState(
  code: string,
  host: Player,
  settings: RoomSettings,
): PublicRoomState {
  return {
    code,
    status: 'lobby',
    hostId: host.id,
    settings,
    players: [host],
    words: [],
    revealed: {},
    turnOrder: getTeamsForMode(settings.mode),
    currentTurnIndex: 0,
    eliminatedTeams: [],
    phase: 'spymaster',
    currentClue: null,
    guessesRemaining: null,
    clueHistory: [],
    remainingCounts: {},
    outcome: null,
    fullKeyMap: null,
    roundNumber: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function startNewRoundState(
  room: PublicRoomState,
  newSettings?: RoomSettings,
): { publicState: PublicRoomState; keyMap: CardRole[] } {
  const settings = newSettings ?? room.settings;
  const teams = getTeamsForMode(settings.mode);
  const { words, keyMap, turnOrder, remainingCounts } = generateRound(settings);

  // Se mudou de 3 equipes para 2 equipes, remove equipe 'green' dos jogadores
  const players = room.players.map((p) => {
    if (p.team && !teams.includes(p.team)) {
      return { ...p, team: null, role: null };
    }
    return p;
  });

  const publicState: PublicRoomState = {
    ...room,
    status: 'playing',
    settings,
    players,
    words,
    revealed: {},
    turnOrder,
    currentTurnIndex: 0,
    eliminatedTeams: [],
    phase: 'spymaster',
    currentClue: null,
    guessesRemaining: null,
    clueHistory: [],
    remainingCounts,
    outcome: null,
    fullKeyMap: null,
    roundNumber: room.roundNumber + 1,
    updatedAt: new Date().toISOString(),
  };

  return { publicState, keyMap };
}
