import {
  applyDuetRevealCard,
  applyEndTurn,
  applyRevealCard,
  applySubmitClue,
  applySubmitHiddenBet,
  applyTimeoutTurn,
  createInitialRoomState,
  generateRoomCode,
  getTeamsForMode,
  rotateSpymastersInTeams,
  shufflePlayersIntoTeams,
  startNewDuetRoundState,
  startNewRoundState,
} from '../game/engine';
import type {
  CardRole,
  ClueCount,
  DuetCardRole,
  Player,
  PlayerRole,
  PlayerScoreEntry,
  PublicRoomState,
  RoomSettings,
  TeamId,
} from '../types/game';

const PUBLIC_PREFIX = 'cs_demo_room_public_';
const SECRET_PREFIX = 'cs_demo_room_secret_';
const DUET_SECRET_PREFIX = 'cs_demo_room_duet_';
const CHANNEL_NAME = 'codigo_secreto_demo_sync';

function broadcastRoomUpdate(code: string) {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage({ type: 'room_updated', code });
    channel.close();
  }
}

function readPublic(code: string): PublicRoomState | null {
  const raw = localStorage.getItem(PUBLIC_PREFIX + code.toUpperCase());
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PublicRoomState;
  } catch {
    return null;
  }
}

function writePublic(state: PublicRoomState): void {
  localStorage.setItem(PUBLIC_PREFIX + state.code.toUpperCase(), JSON.stringify(state));
  broadcastRoomUpdate(state.code);
}

function readSecret(code: string): CardRole[] | null {
  const raw = localStorage.getItem(SECRET_PREFIX + code.toUpperCase());
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CardRole[];
  } catch {
    return null;
  }
}

function writeSecret(code: string, keyMap: CardRole[]): void {
  localStorage.setItem(SECRET_PREFIX + code.toUpperCase(), JSON.stringify(keyMap));
}

function readDuetSecret(code: string): { sideA: DuetCardRole[]; sideB: DuetCardRole[] } | null {
  const raw = localStorage.getItem(DUET_SECRET_PREFIX + code.toUpperCase());
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { sideA: DuetCardRole[]; sideB: DuetCardRole[] };
  } catch {
    return null;
  }
}

function writeDuetSecret(
  code: string,
  maps: { sideA: DuetCardRole[]; sideB: DuetCardRole[] } | null,
): void {
  if (!maps) {
    localStorage.removeItem(DUET_SECRET_PREFIX + code.toUpperCase());
    return;
  }
  localStorage.setItem(DUET_SECRET_PREFIX + code.toUpperCase(), JSON.stringify(maps));
}

export const localRoomBackend = {
  async createRoom(player: Player, settings: RoomSettings): Promise<PublicRoomState> {
    let code = generateRoomCode(4);
    while (readPublic(code)) {
      code = generateRoomCode(4);
    }
    const initialPlayer: Player =
      settings.mode === 'duet'
        ? { ...player, isHost: true, team: 'green', role: null, duetSide: 'A' }
        : { ...player, isHost: true };
    const state = createInitialRoomState(code, initialPlayer, settings);
    writePublic(state);
    writeSecret(code, []);
    writeDuetSecret(code, null);
    return state;
  },

  async joinRoom(code: string, player: Player): Promise<PublicRoomState> {
    const upper = code.trim().toUpperCase();
    const state = readPublic(upper);
    if (!state) {
      throw new Error('Sala não encontrada no modo local. Crie uma sala ou abra no mesmo navegador.');
    }

    const exists = state.players.some((p) => p.id === player.id);
    if (!exists && state.settings.mode === 'duet' && state.players.length >= 2) {
      throw new Error('Sala do Modo Dupla completa (máximo 2 jogadores).');
    }

    let nextPlayer: Player = { ...player, isHost: state.players.length === 0 };
    if (!exists && state.settings.mode === 'duet') {
      const hasA = state.players.some((p) => p.duetSide === 'A');
      nextPlayer = {
        ...nextPlayer,
        team: 'green',
        role: null,
        duetSide: hasA ? 'B' : 'A',
      };
    }

    const players = exists
      ? state.players.map((p) => (p.id === player.id ? { ...p, name: player.name } : p))
      : [...state.players, nextPlayer];

    const next: PublicRoomState = {
      ...state,
      players,
      updatedAt: new Date().toISOString(),
    };
    writePublic(next);
    return next;
  },

  async getRoom(code: string): Promise<PublicRoomState | null> {
    return readPublic(code);
  },

  async updatePlayerRole(
    code: string,
    playerId: string,
    team: TeamId | null,
    role: PlayerRole | null,
  ): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');

    if (team === 'green' && state.settings.mode !== '3teams') {
      throw new Error('Equipe Verde só existe no modo 3 equipes.');
    }

    const current = state.players.find((p) => p.id === playerId);
    if (!current) throw new Error('Jogador não encontrado.');

    if (state.status === 'playing' && role === 'spymaster' && current.role === 'operative') {
      throw new Error('Você não pode trocar de Operativo para Espião Mestre durante a partida.');
    }

    const teamLimit = state.settings.teamPlayerLimit ?? null;

    if (team && teamLimit !== null) {
      const teamCount = state.players.filter(
        (p) => p.team === team && p.id !== playerId,
      ).length;
      if (teamCount >= teamLimit) {
        throw new Error(`Esta equipe já atingiu o limite de ${teamLimit} jogadores.`);
      }
    }

    if (role === 'spymaster' && team) {
      const taken = state.players.some(
        (p) => p.team === team && p.role === 'spymaster' && p.id !== playerId,
      );
      if (taken) {
        throw new Error('Esta equipe já possui um Espião Mestre.');
      }
    }

    const players = state.players.map((p) => (p.id === playerId ? { ...p, team, role } : p));
    const next: PublicRoomState = {
      ...state,
      players,
      updatedAt: new Date().toISOString(),
    };
    writePublic(next);
    return next;
  },

  async updateSettings(code: string, hostId: string, settings: RoomSettings): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    if (state.hostId !== hostId) throw new Error('Apenas o anfitrião pode alterar as configurações.');

    const teams = getTeamsForMode(settings.mode);
    const players = state.players.map((p) =>
      p.team && !teams.includes(p.team) ? { ...p, team: null, role: null } : p,
    );

    const next: PublicRoomState = {
      ...state,
      settings,
      players,
      updatedAt: new Date().toISOString(),
    };
    writePublic(next);
    return next;
  },

  async shufflePlayers(code: string, hostId: string): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    if (state.hostId !== hostId) throw new Error('Apenas o anfitrião pode embaralhar equipes.');

    const players = shufflePlayersIntoTeams(state.players, state.settings.mode);
    const next: PublicRoomState = {
      ...state,
      players,
      updatedAt: new Date().toISOString(),
    };
    writePublic(next);
    return next;
  },

  async rotateSpymasters(code: string, hostId: string): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    if (state.hostId !== hostId) throw new Error('Apenas o anfitrião pode inverter papéis.');

    const players = rotateSpymastersInTeams(state.players, state.settings.mode);
    const next: PublicRoomState = {
      ...state,
      players,
      updatedAt: new Date().toISOString(),
    };
    writePublic(next);
    return next;
  },

  async startGame(code: string, hostId: string, newSettings?: RoomSettings): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    if (state.hostId !== hostId) throw new Error('Apenas o anfitrião pode iniciar a partida.');

    const effectiveSettings = newSettings ?? state.settings;
    if (effectiveSettings.mode === 'duet') {
      if (state.players.length !== 2) {
        throw new Error('O Modo Dupla exige exatamente 2 jogadores na sala.');
      }
      const { publicState, sideA, sideB } = startNewDuetRoundState(state, effectiveSettings);
      writeSecret(code, []);
      writeDuetSecret(code, { sideA, sideB });
      writePublic(publicState);
      return publicState;
    }

    const { publicState, keyMap } = startNewRoundState(state, effectiveSettings);
    writeDuetSecret(code, null);
    writeSecret(code, keyMap);
    writePublic(publicState);
    return publicState;
  },

  async getSpymasterKey(code: string, playerId: string): Promise<CardRole[] | null> {
    const state = readPublic(code);
    if (!state) return null;
    if (state.settings.mode === 'duet') {
      const player = state.players.find((p) => p.id === playerId);
      const maps = readDuetSecret(code);
      if (!player || !maps) return null;
      return player.duetSide === 'A' ? maps.sideA : player.duetSide === 'B' ? maps.sideB : null;
    }
    if (state.status === 'finished') {
      return readSecret(code);
    }
    const player = state.players.find((p) => p.id === playerId);
    if (!player || player.role !== 'spymaster') {
      return null;
    }
    return readSecret(code);
  },

  async submitClue(
    code: string,
    playerId: string,
    word: string,
    count: ClueCount,
  ): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    const next = applySubmitClue(state, playerId, word, count);
    writePublic(next);
    return next;
  },

  async revealCard(code: string, playerId: string, cardIndex: number): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    if (state.settings.mode === 'duet') {
      const maps = readDuetSecret(code);
      if (!maps) throw new Error('Mapas do Modo Dupla não encontrados.');
      const next = applyDuetRevealCard(state, maps, playerId, cardIndex);
      writePublic(next);
      return next;
    }
    const keyMap = readSecret(code);
    if (!keyMap) throw new Error('Mapa não encontrado.');
    const next = applyRevealCard(state, keyMap, playerId, cardIndex);
    writePublic(next);
    return next;
  },

  async endTurn(code: string, playerId: string): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    const duetMaps = state.settings.mode === 'duet' ? readDuetSecret(code) ?? undefined : undefined;
    const next = applyEndTurn(state, playerId, duetMaps);
    writePublic(next);
    return next;
  },

  async timeoutTurn(code: string, expectedTurnEndsAt: string): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    const duetMaps = state.settings.mode === 'duet' ? readDuetSecret(code) ?? undefined : undefined;
    const next = applyTimeoutTurn(state, expectedTurnEndsAt, Date.now(), duetMaps);
    if (next !== state) {
      writePublic(next);
    }
    return next;
  },

  async submitHiddenBet(
    code: string,
    playerId: string,
    cardIndices: number[],
  ): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    const next = applySubmitHiddenBet(state, playerId, cardIndices);
    writePublic(next);
    return next;
  },

  async updateRoomScoreboard(
    code: string,
    hostId: string,
    scoreboard: Record<string, PlayerScoreEntry>,
  ): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    if (state.hostId !== hostId) {
      throw new Error('Apenas o anfitrião pode atualizar o placar da sala.');
    }
    const next: PublicRoomState = {
      ...state,
      pastRoundsScores: scoreboard,
      updatedAt: new Date().toISOString(),
    };
    writePublic(next);
    return next;
  },

  async returnToLobby(code: string, hostId: string): Promise<PublicRoomState> {
    const state = readPublic(code);
    if (!state) throw new Error('Sala não encontrada.');
    if (state.hostId !== hostId) throw new Error('Apenas o anfitrião pode voltar ao lobby.');

    writeSecret(code, []);
    const next: PublicRoomState = {
      ...state,
      status: 'lobby',
      words: [],
      revealed: {},
      eliminatedTeams: [],
      phase: 'spymaster',
      currentClue: null,
      guessesRemaining: null,
      turnCardsRevealedCount: 0,
      hiddenBets: [],
      clueHistory: [],
      remainingCounts: {},
      outcome: null,
      fullKeyMap: null,
      updatedAt: new Date().toISOString(),
    };
    writePublic(next);
    return next;
  },

  async leaveRoom(code: string, playerId: string): Promise<void> {
    const state = readPublic(code);
    if (!state) return;

    const remaining = state.players.filter((p) => p.id !== playerId);
    if (remaining.length === 0) {
      localStorage.removeItem(PUBLIC_PREFIX + code.toUpperCase());
      localStorage.removeItem(SECRET_PREFIX + code.toUpperCase());
      return;
    }

    let hostId = state.hostId;
    let players = remaining;
    if (hostId === playerId) {
      hostId = remaining[0].id;
      players = remaining.map((p, idx) => ({ ...p, isHost: idx === 0 }));
    }

    writePublic({
      ...state,
      hostId,
      players,
      updatedAt: new Date().toISOString(),
    });
  },

  subscribeRoom(code: string, onUpdate: (room: PublicRoomState) => void): () => void {
    const upper = code.toUpperCase();

    const handleChange = () => {
      const latest = readPublic(upper);
      if (latest) onUpdate(latest);
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === PUBLIC_PREFIX + upper) {
        handleChange();
      }
    };
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data?.code?.toUpperCase() === upper) {
          handleChange();
        }
      };
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  },
};
