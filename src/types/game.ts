export type GameMode = '2teams' | '3teams';

export type WordLanguage = 'pt' | 'en' | 'fr';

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
  /** Se true, permite mais de 1 Espião Mestre na mesma equipe. */
  allowMultipleSpymasters?: boolean;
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
  isHost: boolean;
  joinedAt: string;
}

export interface RevealedCard {
  index: number;
  role: CardRole;
  revealedBy: string;
  revealedByTeam: TeamId;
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
  createdAt: string;
}

export type GameEndReason =
  | 'all_words_found'
  | 'assassin_elimination'
  | 'assassin_sudden_death';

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
  roundNumber: number;
  updatedAt: string;
}

export interface RoomSecretState {
  roomCode: string;
  roundNumber: number;
  keyMap: CardRole[];
}
