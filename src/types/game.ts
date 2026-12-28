export type GameMode = '2teams' | '3teams' | 'duet';

export type DuetSide = 'A' | 'B';

export type DuetCardRole = 'green' | 'neutral' | 'assassin';

export type WordLanguage = 'pt' | 'en' | 'fr';

export type TimerPreset = 'off' | 'fast' | 'normal';

export type NewRoundMode = 'same_teams' | 'rotate_spymasters' | 'shuffle_teams';

export type TeamId = 'red' | 'blue' | 'green';

export type CardRole = TeamId | 'neutral' | 'assassin';

export type PlayerRole = 'spymaster' | 'operative';

export type RoomStatus = 'lobby' | 'playing' | 'finished';

export type TurnPhase = 'spymaster' | 'operative';

export interface RoomSettings {
  mode: GameMode;
  /** Apenas no modo 3 equipes: 9/9/9 + 8 neutras + 1 assassino (em vez de 10/9/9 + 7 neutras + 1 assassino). */
  symmetric3Teams: boolean;
  /** Apenas no modo 3 equipes: se true, acertar o assassino encerra a partida imediatamente. */
  suddenDeath3Teams: boolean;
  /** Idioma do banco de palavras (padrão: 'pt'). */
  wordLanguage?: WordLanguage;
  /** Limite máximo de jogadores por equipe (`null` ou undefined = Equipes Livres sem limite). */
  teamPlayerLimit?: number | null;
  /** Preset do timer por turno ('off' | 'fast' | 'normal'; padrão: 'normal'). */
  timerPreset?: TimerPreset;
  /** Limite de turnos no Modo Dupla (9 = padrão, 11 = modo tranquilo). */
  duetMaxTurns?: 9 | 11;
}

export type GameActionType =
  | 'clue_sent'
  | 'card_revealed'
  | 'turn_ended'
  | 'turn_timeout';

export interface GameActionEvent {
  id: string;
  type: GameActionType;
  actorName: string;
  actorTeam: TeamId;
  nextTeam?: TeamId;
  /** Palavra da dica OU wordId da carta revelada (traduzido por jogador). */
  word?: string;
  clueCount?: ClueCount;
  cardRole?: CardRole;
  createdAt: string;
}

export interface PlayerPresence {
  playerId: string;
  name: string;
  team: TeamId | null;
  role: PlayerRole | null;
  markedCardIndex: number | null;
  status: 'online' | 'reconnecting';
  updatedAt: string;
}

export interface Player {
  id: string;
  name: string;
  team: TeamId | null;
  role: PlayerRole | null;
  /** Lado no Modo Dupla ('A' ou 'B'). */
  duetSide?: DuetSide | null;
  isHost: boolean;
  joinedAt: string;
}

export interface RevealedCard {
  index: number;
  role: CardRole;
  revealedBy: string;
  revealedById?: string;
  revealedByTeam: TeamId;
  clueId?: string | null;
  spymasterId?: string | null;
  revealedAt: string;
}

/** Valor da dica: 0 a 9, ou null representando ilimitado (∞). */
export type ClueCount = number | null;

export interface Clue {
  id: string;
  team: TeamId;
  word: string;
  count: ClueCount;
  givenBy: string;
  spymasterId?: string;
  createdAt: string;
}

export interface HiddenBet {
  id: string;
  clueId: string;
  turnTeam: TeamId;
  spymasterId: string | null;
  playerId: string;
  playerName: string;
  playerTeam: TeamId;
  cardIndices: number[];
  createdAt: string;
}

export interface PlayerScoreBreakdown {
  ownHits: number;
  spyClueHits: number;
  hiddenBetHits: number;
  spyDecoyPoints: number;
  assassinOperative: number;
  assassinSpy: number;
  victoryBonus: number;
}

export interface PlayerScoreEntry {
  playerId: string;
  playerName: string;
  lastTeam: TeamId | null;
  operativePoints: number;
  spymasterPoints: number;
  victoryBonus: number;
  totalPoints: number;
  breakdown: PlayerScoreBreakdown;
}

export type GameEndReason =
  | 'all_words_found'
  | 'assassin_elimination'
  | 'assassin_sudden_death'
  | 'duet_out_of_turns';

export interface GameOutcome {
  /** Equipes vencedoras (normalmente 1; pode haver empate em morte súbita no modo 3 equipes). */
  winners: TeamId[];
  reason: GameEndReason;
  triggeredByTeam?: TeamId;
  summary: string;
}

/**
 * Estado PÚBLICO da sala.
 * Importante: `fullKeyMap` permanece SEMPRE `null` enquanto `status !== 'finished'`.
 * Operativos nunca recebem o mapa secreto durante a partida.
 */
export interface PublicRoomState {
  code: string;
  status: RoomStatus;
  hostId: string;
  settings: RoomSettings;
  players: Player[];
  words: string[];
  /** Apenas cartas JÁ reveladas (índice -> informações da revelação). */
  revealed: Record<string, RevealedCard>;
  /** Ordem de turnos das equipes (definida aleatoriamente ao iniciar). */
  turnOrder: TeamId[];
  /** Índice atual em `turnOrder`. */
  currentTurnIndex: number;
  /** Equipes eliminadas pelo assassino (no modo 3 equipes sem morte súbita). */
  eliminatedTeams: TeamId[];
  phase: TurnPhase;
  currentClue: Clue | null;
  /** Palpites restantes no turno atual (`null` = ilimitado, quando dica é 0 ou ∞). */
  guessesRemaining: number | null;
  clueHistory: Clue[];
  /** Contagem de cartas ainda NÃO reveladas de cada equipe. */
  remainingCounts: Partial<Record<TeamId, number>>;
  outcome: GameOutcome | null;
  /** Preenchido apenas quando `status === 'finished'` para revelar todo o tabuleiro. */
  fullKeyMap: CardRole[] | null;
  /** Quantidade de cartas já reveladas no turno atual (trava apostas escondidas após > 0). */
  turnCardsRevealedCount?: number;
  /** Apostas escondidas registradas pelos operativos fora da vez (apuradas apenas ao fim). */
  hiddenBets?: HiddenBet[];
  /** Placar acumulado de rodadas anteriores nesta sala. */
  pastRoundsScores?: Record<string, PlayerScoreEntry>;
  /** Contador de turnos dentro da rodada atual (0 = 1º turno do Espião). */
  turnNumber?: number;
  /** Timestamp ISO de término do turno atual (null se timer desligado). */
  turnEndsAt?: string | null;
  /** Última ação da partida para feed visual sincronizado em tempo real. */
  lastAction?: GameActionEvent | null;
  /** Modo Dupla: qual lado está dando a dica no turno atual ('A' ou 'B'). */
  duetActiveClueSide?: DuetSide;
  /** Modo Dupla: lado que começou a rodada atual (para inverter na próxima). */
  duetStarterSide?: DuetSide;
  /** Modo Dupla: turnos restantes (começa em 9 ou 11). */
  duetTurnsRemaining?: number;
  /** Modo Dupla: palavras verdes únicas restantes (começa em 15). */
  duetWordsRemaining?: number;
  /** Modo Dupla: marcas discretas de erro neutro por lado (não trava a carta). */
  duetNeutralMarks?: Record<string, DuetSide[]>;
  /** Modo Dupla: ambos os mapas revelados apenas quando `status === 'finished'`. */
  duetFullMaps?: { sideA: DuetCardRole[]; sideB: DuetCardRole[] } | null;
  roundNumber: number;
  updatedAt: string;
}

export interface RoomSecretState {
  roomCode: string;
  roundNumber: number;
  keyMap: CardRole[];
}
