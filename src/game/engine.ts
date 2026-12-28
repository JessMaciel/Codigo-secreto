import { getMultilingualWordIds } from '../data/wordBanks';
import type {
  CardRole,
  Clue,
  ClueCount,
  GameActionEvent,
  GameMode,
  GameOutcome,
  HiddenBet,
  Player,
  PlayerScoreEntry,
  PublicRoomState,
  RoomSettings,
  TeamId,
  TimerPreset,
  TurnPhase,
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

  const pool = getMultilingualWordIds();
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

export function getMaxHiddenBetsForClue(count: ClueCount): number {
  if (count === null || count <= 0) {
    return 1;
  }
  return count;
}

/**
 * Duração do timer em segundos por preset e fase.
 * - Normal (padrão): 1º turno Espião 150s, seguintes 90s, Operativos 60s
 * - Rápido: 1º turno Espião 90s, seguintes 60s, Operativos 45s
 * - Desligado: null
 */
export function getTimerDurationSeconds(
  preset: TimerPreset | undefined,
  phase: TurnPhase,
  turnNumber: number,
): number | null {
  const effective: TimerPreset = preset ?? 'normal';
  if (effective === 'off') return null;

  if (phase === 'operative') {
    return effective === 'fast' ? 45 : 60;
  }

  // Fase do Espião Mestre
  if (turnNumber <= 0) {
    return effective === 'fast' ? 90 : 150;
  }
  return effective === 'fast' ? 60 : 90;
}

export function computeTurnEndsAt(
  preset: TimerPreset | undefined,
  phase: TurnPhase,
  turnNumber: number,
  nowMs = Date.now(),
): string | null {
  const secs = getTimerDurationSeconds(preset, phase, turnNumber);
  if (secs === null) return null;
  return new Date(nowMs + secs * 1000).toISOString();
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

  const now = new Date().toISOString();
  const clue: Clue = {
    id: generateId(),
    team: activeTeam,
    word: validated.word,
    count,
    givenBy: player.name,
    spymasterId: player.id,
    createdAt: now,
  };

  const lastAction: GameActionEvent = {
    id: generateId(),
    type: 'clue_sent',
    actorName: player.name,
    actorTeam: activeTeam,
    word: validated.word,
    clueCount: count,
    createdAt: now,
  };

  const turnNumber = room.turnNumber ?? 0;

  return {
    ...room,
    phase: 'operative',
    currentClue: clue,
    guessesRemaining: getInitialGuessesForClue(count),
    turnCardsRevealedCount: 0,
    turnEndsAt: computeTurnEndsAt(room.settings.timerPreset, 'operative', turnNumber),
    lastAction,
    clueHistory: [clue, ...room.clueHistory],
    updatedAt: now,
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
  const nextTeam = room.turnOrder[nextIndex] ?? activeTeam;
  const nextTurnNumber = (room.turnNumber ?? 0) + 1;
  const now = new Date().toISOString();

  const lastAction: GameActionEvent = {
    id: generateId(),
    type: 'turn_ended',
    actorName: player.name,
    actorTeam: activeTeam,
    nextTeam,
    createdAt: now,
  };

  return {
    ...room,
    currentTurnIndex: nextIndex,
    turnNumber: nextTurnNumber,
    phase: 'spymaster',
    currentClue: null,
    guessesRemaining: null,
    turnCardsRevealedCount: 0,
    turnEndsAt: computeTurnEndsAt(room.settings.timerPreset, 'spymaster', nextTurnNumber),
    lastAction,
    updatedAt: now,
  };
}

/**
 * Passa a vez automaticamente quando o timer expira (idempotente: valida `expectedTurnEndsAt`).
 */
export function applyTimeoutTurn(
  room: PublicRoomState,
  expectedTurnEndsAt: string,
  nowMs = Date.now(),
): PublicRoomState {
  if (room.status !== 'playing') return room;
  if (!room.turnEndsAt || room.turnEndsAt !== expectedTurnEndsAt) {
    return room;
  }
  const endsMs = Date.parse(room.turnEndsAt);
  if (Number.isNaN(endsMs) || nowMs < endsMs) {
    return room;
  }

  const activeTeam = getActiveTeam(room);
  const nextIndex = getNextActiveTurnIndex(room.turnOrder, room.currentTurnIndex, room.eliminatedTeams);
  const nextTeam = room.turnOrder[nextIndex] ?? activeTeam;
  const nextTurnNumber = (room.turnNumber ?? 0) + 1;
  const now = new Date(nowMs).toISOString();

  const lastAction: GameActionEvent = {
    id: generateId(),
    type: 'turn_timeout',
    actorName: '',
    actorTeam: activeTeam,
    nextTeam,
    createdAt: now,
  };

  return {
    ...room,
    currentTurnIndex: nextIndex,
    turnNumber: nextTurnNumber,
    phase: 'spymaster',
    currentClue: null,
    guessesRemaining: null,
    turnCardsRevealedCount: 0,
    turnEndsAt: computeTurnEndsAt(room.settings.timerPreset, 'spymaster', nextTurnNumber, nowMs),
    lastAction,
    updatedAt: now,
  };
}

export function applySubmitHiddenBet(
  room: PublicRoomState,
  playerId: string,
  rawCardIndices: number[],
): PublicRoomState {
  if (room.status !== 'playing' || room.phase !== 'operative' || !room.currentClue) {
    throw new Error('Apostas escondidas só podem ser enviadas durante a fase de palpites.');
  }

  if ((room.turnCardsRevealedCount ?? 0) > 0) {
    throw new Error('As apostas deste turno já travaram porque a equipe ativa revelou uma carta.');
  }

  const player = room.players.find((p) => p.id === playerId);
  const activeTeam = getActiveTeam(room);
  if (!player || player.role !== 'operative' || !player.team || player.team === activeTeam) {
    throw new Error('Apenas Operativos das equipes em espera podem registrar apostas escondidas.');
  }

  const clueId = room.currentClue.id;
  const existingBets = room.hiddenBets ?? [];
  if (existingBets.some((b) => b.clueId === clueId && b.playerId === playerId)) {
    throw new Error('Você já confirmou seu palpite escondido para esta dica.');
  }

  const uniqueIndices = Array.from(new Set(rawCardIndices));
  const maxBets = getMaxHiddenBetsForClue(room.currentClue.count);
  if (uniqueIndices.length < 1 || uniqueIndices.length > maxBets) {
    throw new Error(`Escolha entre 1 e ${maxBets} carta(s) para sua aposta escondida.`);
  }

  for (const idx of uniqueIndices) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= room.words.length) {
      throw new Error('Carta inválida na aposta escondida.');
    }
    if (room.revealed[String(idx)]) {
      throw new Error('Não é possível apostar em uma carta já revelada.');
    }
  }

  const bet: HiddenBet = {
    id: generateId(),
    clueId,
    turnTeam: activeTeam,
    spymasterId: room.currentClue.spymasterId ?? null,
    playerId: player.id,
    playerName: player.name,
    playerTeam: player.team,
    cardIndices: uniqueIndices,
    createdAt: new Date().toISOString(),
  };

  return {
    ...room,
    hiddenBets: [...existingBets, bet],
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
      revealedById: player.id,
      revealedByTeam: activeTeam,
      clueId: room.currentClue?.id ?? null,
      spymasterId: room.currentClue?.spymasterId ?? null,
      revealedAt: now,
    },
  };
  const nextTurnRevealedCount = (room.turnCardsRevealedCount ?? 0) + 1;
  const cardAction: GameActionEvent = {
    id: generateId(),
    type: 'card_revealed',
    actorName: player.name,
    actorTeam: activeTeam,
    word: room.words[cardIndex],
    cardRole,
    createdAt: now,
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
        turnEndsAt: null,
        lastAction: cardAction,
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
        turnEndsAt: null,
        lastAction: cardAction,
        outcome,
        fullKeyMap: [...keyMap],
        updatedAt: now,
      };
    }

    // Modo 3 equipes padrão: elimina equipe e continua entre as 2 restantes
    const nextIndex = getNextActiveTurnIndex(room.turnOrder, room.currentTurnIndex, eliminatedTeams);
    const nextTurnNumber = (room.turnNumber ?? 0) + 1;
    return {
      ...room,
      revealed,
      remainingCounts,
      eliminatedTeams,
      currentTurnIndex: nextIndex,
      turnNumber: nextTurnNumber,
      phase: 'spymaster',
      currentClue: null,
      guessesRemaining: null,
      turnCardsRevealedCount: 0,
      turnEndsAt: computeTurnEndsAt(room.settings.timerPreset, 'spymaster', nextTurnNumber),
      lastAction: { ...cardAction, nextTeam: room.turnOrder[nextIndex] },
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
        turnCardsRevealedCount: nextTurnRevealedCount,
        turnEndsAt: null,
        lastAction: cardAction,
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
      const nextTurnNumber = (room.turnNumber ?? 0) + 1;
      return {
        ...room,
        revealed,
        remainingCounts,
        currentTurnIndex: nextIndex,
        turnNumber: nextTurnNumber,
        phase: 'spymaster',
        currentClue: null,
        guessesRemaining: null,
        turnCardsRevealedCount: 0,
        turnEndsAt: computeTurnEndsAt(room.settings.timerPreset, 'spymaster', nextTurnNumber),
        lastAction: { ...cardAction, nextTeam: room.turnOrder[nextIndex] },
        updatedAt: now,
      };
    }

    return {
      ...room,
      revealed,
      remainingCounts,
      guessesRemaining: nextGuesses,
      turnCardsRevealedCount: nextTurnRevealedCount,
      lastAction: cardAction,
      updatedAt: now,
    };
  }

  // 4) Carta neutra ou de outra equipe: encerra turno automaticamente
  const nextIndex = getNextActiveTurnIndex(room.turnOrder, room.currentTurnIndex, room.eliminatedTeams);
  const nextTurnNumber = (room.turnNumber ?? 0) + 1;
  return {
    ...room,
    revealed,
    remainingCounts,
    currentTurnIndex: nextIndex,
    turnNumber: nextTurnNumber,
    phase: 'spymaster',
    currentClue: null,
    guessesRemaining: null,
    turnCardsRevealedCount: 0,
    turnEndsAt: computeTurnEndsAt(room.settings.timerPreset, 'spymaster', nextTurnNumber),
    lastAction: { ...cardAction, nextTeam: room.turnOrder[nextIndex] },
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

/**
 * Mantém exatamente as mesmas equipes, mas faz rotação do Espião Mestre:
 * em equipes com 2+ jogadores, o Espião atual vira Operativo e um Operativo
 * da mesma equipe vira o novo Espião Mestre (sempre máximo 1 Espião por equipe).
 */
export function rotateSpymastersInTeams(players: Player[], mode: GameMode): Player[] {
  const teams = getTeamsForMode(mode);
  const newSpyByTeam = new Map<TeamId, string>();

  for (const team of teams) {
    const members = players.filter((p) => p.team === team);
    if (members.length < 2) continue;

    const currentSpyIdx = members.findIndex((p) => p.role === 'spymaster');
    const nextSpy =
      currentSpyIdx >= 0
        ? members[(currentSpyIdx + 1) % members.length]
        : members[0];
    newSpyByTeam.set(team, nextSpy.id);
  }

  return players.map((p) => {
    if (!p.team || !teams.includes(p.team)) {
      return p.team && !teams.includes(p.team) ? { ...p, team: null, role: null } : p;
    }
    const nextSpyId = newSpyByTeam.get(p.team);
    if (!nextSpyId) return p;
    return {
      ...p,
      role: p.id === nextSpyId ? 'spymaster' : 'operative',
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
    turnCardsRevealedCount: 0,
    hiddenBets: [],
    pastRoundsScores: {},
    turnNumber: 0,
    turnEndsAt: null,
    lastAction: null,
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

  // Se a rodada anterior terminou, acumula a pontuação no placar da sala
  const pastRoundsScores =
    room.status === 'finished'
      ? mergeScoreboards(room.pastRoundsScores ?? {}, calculateMatchScores(room))
      : room.pastRoundsScores ?? {};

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
    turnCardsRevealedCount: 0,
    hiddenBets: [],
    pastRoundsScores,
    turnNumber: 0,
    turnEndsAt: computeTurnEndsAt(settings.timerPreset, 'spymaster', 0),
    lastAction: null,
    clueHistory: [],
    remainingCounts,
    outcome: null,
    fullKeyMap: null,
    roundNumber: room.roundNumber + 1,
    updatedAt: new Date().toISOString(),
  };

  return { publicState, keyMap };
}

function createEmptyScoreEntry(
  playerId: string,
  playerName: string,
  lastTeam: TeamId | null,
): PlayerScoreEntry {
  return {
    playerId,
    playerName,
    lastTeam,
    operativePoints: 0,
    spymasterPoints: 0,
    victoryBonus: 0,
    totalPoints: 0,
    breakdown: {
      ownHits: 0,
      spyClueHits: 0,
      hiddenBetHits: 0,
      spyDecoyPoints: 0,
      assassinOperative: 0,
      assassinSpy: 0,
      victoryBonus: 0,
    },
  };
}

/**
 * Calcula a pontuação individual da partida concluída (zero spoiler — usa `fullKeyMap`).
 * Regras:
 * - Acerto do próprio time (na sua vez): +1 pt Operativo (quem revelou) e +1 pt Espião (Espião da vez).
 * - Aposta escondida certa (carta é da equipe da dica): +1 pt Operativo (quem apostou).
 * - Aposta escondida errada (duelo justo): +1 pt Espião (Espião que deu a dica).
 * - Assassino: -2 pts Operativo (quem revelou) e -1 pt Espião (Espião da vez).
 * - Bônus de vitória: +3 pts no Total para cada jogador da equipe vencedora.
 */
export function calculateMatchScores(room: PublicRoomState): Record<string, PlayerScoreEntry> {
  const scores: Record<string, PlayerScoreEntry> = {};

  const ensurePlayer = (id: string, name: string, team: TeamId | null): PlayerScoreEntry => {
    if (!scores[id]) {
      scores[id] = createEmptyScoreEntry(id, name, team);
    } else if (team) {
      scores[id].lastTeam = team;
    }
    return scores[id];
  };

  // Inicializa todos os jogadores atuais na sala
  for (const p of room.players) {
    ensurePlayer(p.id, p.name, p.team);
  }

  const findSpymasterForTeam = (team: TeamId): Player | undefined =>
    room.players.find((p) => p.team === team && p.role === 'spymaster');

  const resolveSpymaster = (
    spymasterId: string | null | undefined,
    team: TeamId,
  ): { id: string; name: string; team: TeamId } | null => {
    if (spymasterId) {
      const found = room.players.find((p) => p.id === spymasterId);
      if (found) return { id: found.id, name: found.name, team };
      return { id: spymasterId, name: scores[spymasterId]?.playerName ?? 'Espião', team };
    }
    const fallback = findSpymasterForTeam(team);
    return fallback ? { id: fallback.id, name: fallback.name, team } : null;
  };

  // 1) Cartas reveladas na partida
  for (const card of Object.values(room.revealed)) {
    const opPlayer = card.revealedById
      ? room.players.find((p) => p.id === card.revealedById)
      : room.players.find((p) => p.name === card.revealedBy && p.team === card.revealedByTeam);
    const opId = card.revealedById ?? opPlayer?.id;
    const spy = resolveSpymaster(card.spymasterId, card.revealedByTeam);

    if (card.role === card.revealedByTeam) {
      // Acertou carta do próprio time
      if (opId) {
        const entry = ensurePlayer(opId, card.revealedBy, card.revealedByTeam);
        entry.operativePoints += 1;
        entry.breakdown.ownHits += 1;
      }
      if (spy) {
        const spyEntry = ensurePlayer(spy.id, spy.name, spy.team);
        spyEntry.spymasterPoints += 1;
        spyEntry.breakdown.spyClueHits += 1;
      }
    } else if (card.role === 'assassin') {
      // Acertou o Assassino
      if (opId) {
        const entry = ensurePlayer(opId, card.revealedBy, card.revealedByTeam);
        entry.operativePoints -= 2;
        entry.breakdown.assassinOperative += 1;
      }
      if (spy) {
        const spyEntry = ensurePlayer(spy.id, spy.name, spy.team);
        spyEntry.spymasterPoints -= 1;
        spyEntry.breakdown.assassinSpy += 1;
      }
    }
  }

  // 2) Apostas escondidas (apuradas apenas com o mapa completo ao fim da partida)
  const keyMap = room.fullKeyMap;
  if (keyMap && room.hiddenBets && room.hiddenBets.length > 0) {
    for (const bet of room.hiddenBets) {
      const bettor = ensurePlayer(bet.playerId, bet.playerName, bet.playerTeam);
      const clueSpy = resolveSpymaster(bet.spymasterId, bet.turnTeam);

      for (const cardIndex of bet.cardIndices) {
        const actualRole = keyMap[cardIndex];
        if (!actualRole) continue;

        if (actualRole === bet.turnTeam) {
          // Aposta escondida certa -> +1 pt Operativo
          bettor.operativePoints += 1;
          bettor.breakdown.hiddenBetHits += 1;
        } else if (clueSpy) {
          // Aposta escondida errada -> +1 pt Espião (despiste)
          const spyEntry = ensurePlayer(clueSpy.id, clueSpy.name, clueSpy.team);
          spyEntry.spymasterPoints += 1;
          spyEntry.breakdown.spyDecoyPoints += 1;
        }
      }
    }
  }

  // 3) Bônus de vitória (+3 pts no Total para cada jogador da equipe vencedora)
  const winners = room.outcome?.winners ?? [];
  if (winners.length > 0) {
    for (const p of room.players) {
      if (p.team && winners.includes(p.team)) {
        const entry = ensurePlayer(p.id, p.name, p.team);
        entry.victoryBonus += 3;
        entry.breakdown.victoryBonus += 3;
      }
    }
  }

  // 4) Calcula totais finais
  for (const entry of Object.values(scores)) {
    entry.totalPoints = entry.operativePoints + entry.spymasterPoints + entry.victoryBonus;
  }

  return scores;
}

export function mergeScoreboards(
  base: Record<string, PlayerScoreEntry>,
  addition: Record<string, PlayerScoreEntry>,
): Record<string, PlayerScoreEntry> {
  const merged: Record<string, PlayerScoreEntry> = {};

  for (const [id, entry] of Object.entries(base)) {
    merged[id] = {
      ...entry,
      breakdown: { ...entry.breakdown },
    };
  }

  for (const [id, add] of Object.entries(addition)) {
    if (!merged[id]) {
      merged[id] = {
        ...add,
        breakdown: { ...add.breakdown },
      };
    } else {
      const cur = merged[id];
      cur.playerName = add.playerName || cur.playerName;
      cur.lastTeam = add.lastTeam ?? cur.lastTeam;
      cur.operativePoints += add.operativePoints;
      cur.spymasterPoints += add.spymasterPoints;
      cur.victoryBonus += add.victoryBonus;
      cur.totalPoints = cur.operativePoints + cur.spymasterPoints + cur.victoryBonus;
      cur.breakdown.ownHits += add.breakdown.ownHits;
      cur.breakdown.spyClueHits += add.breakdown.spyClueHits;
      cur.breakdown.hiddenBetHits += add.breakdown.hiddenBetHits;
      cur.breakdown.spyDecoyPoints += add.breakdown.spyDecoyPoints;
      cur.breakdown.assassinOperative += add.breakdown.assassinOperative;
      cur.breakdown.assassinSpy += add.breakdown.assassinSpy;
      cur.breakdown.victoryBonus += add.breakdown.victoryBonus;
    }
  }

  return merged;
}
