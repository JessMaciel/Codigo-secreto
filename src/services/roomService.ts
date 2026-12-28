import {
  createInitialRoomState,
  generateDuetRound,
  generateRoomCode,
  generateRound,
  rotateSpymastersInTeams,
  shufflePlayersIntoTeams,
} from '../game/engine';
import type {
  CardRole,
  ClueCount,
  Player,
  PlayerPresence,
  PlayerRole,
  PlayerScoreEntry,
  PublicRoomState,
  RoomSettings,
  TeamId,
} from '../types/game';
import { localRoomBackend } from './localRoomStore';
import { isSupabaseConfigured, supabase } from './supabaseClient';

export type BackendMode = 'supabase' | 'local';
export type RealtimeChannelState = 'connected' | 'reconnecting' | 'disconnected';

export function getActiveBackendMode(): BackendMode {
  return isSupabaseConfigured ? 'supabase' : 'local';
}

function throwIfError(error: { message?: string } | null, fallback: string): void {
  if (error) {
    throw new Error(error.message || fallback);
  }
}

export const roomService = {
  isRealtimeOnline(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  async createRoom(player: Player, settings: RoomSettings): Promise<PublicRoomState> {
    if (!supabase) {
      return localRoomBackend.createRoom(player, settings);
    }

    // Tenta até 5 códigos únicos curtos de 4 caracteres
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateRoomCode(4);
      const hostPlayer: Player =
        settings.mode === 'duet'
          ? { ...player, isHost: true, team: 'green', role: null, duetSide: 'A' }
          : { ...player, isHost: true };
      const initialState = createInitialRoomState(code, hostPlayer, settings);

      const { data, error } = await supabase.rpc('create_room', {
        p_code: code,
        p_state: initialState,
      });

      if (!error && data) {
        return data as PublicRoomState;
      }
      if (error && !error.message.includes('já está em uso')) {
        throw new Error(error.message);
      }
    }

    throw new Error('Não foi possível gerar um código de sala único. Tente novamente.');
  },

  async joinRoom(code: string, player: Player): Promise<PublicRoomState> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.joinRoom(upper, player);
    }

    const { data, error } = await supabase.rpc('join_room', {
      p_code: upper,
      p_player: player,
    });
    throwIfError(error, 'Erro ao entrar na sala.');
    return data as PublicRoomState;
  },

  async getRoom(code: string): Promise<PublicRoomState | null> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.getRoom(upper);
    }

    const { data, error } = await supabase
      .from('rooms')
      .select('state')
      .eq('code', upper)
      .maybeSingle();

    throwIfError(error, 'Erro ao carregar a sala.');
    return (data?.state as PublicRoomState) ?? null;
  },

  async updatePlayerRole(
    code: string,
    playerId: string,
    team: TeamId | null,
    role: PlayerRole | null,
  ): Promise<PublicRoomState> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.updatePlayerRole(upper, playerId, team, role);
    }

    const { data, error } = await supabase.rpc('update_player_role', {
      p_code: upper,
      p_player_id: playerId,
      p_team: team,
      p_role: role,
    });
    throwIfError(error, 'Não foi possível atualizar equipe/papel.');
    return data as PublicRoomState;
  },

  async updateSettings(
    code: string,
    hostId: string,
    settings: RoomSettings,
  ): Promise<PublicRoomState> {
    if (!supabase) {
      return localRoomBackend.updateSettings(code, hostId, settings);
    }

    const { data, error } = await supabase.rpc('update_room_settings', {
      p_code: code,
      p_host_id: hostId,
      p_settings: settings,
    });
    throwIfError(error, 'Erro ao atualizar configurações da sala.');
    return data as PublicRoomState;
  },

  async shufflePlayers(
    code: string,
    hostId: string,
    currentRoom: PublicRoomState,
  ): Promise<PublicRoomState> {
    if (!supabase) {
      return localRoomBackend.shufflePlayers(code, hostId);
    }

    const shuffled = shufflePlayersIntoTeams(currentRoom.players, currentRoom.settings.mode);
    const { data, error } = await supabase.rpc('shuffle_room_players', {
      p_code: code,
      p_host_id: hostId,
      p_players: shuffled,
    });
    throwIfError(error, 'Erro ao embaralhar jogadores.');
    return data as PublicRoomState;
  },

  async rotateSpymasters(
    code: string,
    hostId: string,
    currentRoom: PublicRoomState,
  ): Promise<PublicRoomState> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.rotateSpymasters(upper, hostId);
    }

    const rotated = rotateSpymastersInTeams(currentRoom.players, currentRoom.settings.mode);
    const { data, error } = await supabase.rpc('shuffle_room_players', {
      p_code: upper,
      p_host_id: hostId,
      p_players: rotated,
    });
    throwIfError(error, 'Erro ao inverter papéis.');
    return data as PublicRoomState;
  },

  async startGame(
    code: string,
    hostId: string,
    settings: RoomSettings,
  ): Promise<PublicRoomState> {
    if (!supabase) {
      return localRoomBackend.startGame(code, hostId, settings);
    }

    // Sorteia apenas as palavras públicas no cliente; o mapa secreto (ou mapas A/B do Dupla) é gerado 100% no Postgres!
    const words =
      settings.mode === 'duet' ? generateDuetRound().words : generateRound(settings).words;
    const { data, error } = await supabase.rpc('start_game', {
      p_code: code,
      p_host_id: hostId,
      p_words: words,
      p_settings: settings,
    });
    throwIfError(error, 'Erro ao iniciar a partida.');
    return data as PublicRoomState;
  },

  async getSpymasterKey(code: string, playerId: string): Promise<CardRole[] | null> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.getSpymasterKey(upper, playerId);
    }

    const { data, error } = await supabase.rpc('get_spymaster_key', {
      p_code: upper,
      p_player_id: playerId,
    });
    if (error) {
      throw new Error(error.message || 'Erro ao obter mapa do Espião Mestre.');
    }
    return (data as CardRole[] | null) ?? null;
  },

  async submitClue(
    code: string,
    playerId: string,
    word: string,
    count: ClueCount,
  ): Promise<PublicRoomState> {
    if (!supabase) {
      return localRoomBackend.submitClue(code, playerId, word, count);
    }

    const { data, error } = await supabase.rpc('submit_clue', {
      p_code: code,
      p_player_id: playerId,
      p_word: word,
      p_count: count,
    });
    throwIfError(error, 'Erro ao enviar dica.');
    return data as PublicRoomState;
  },

  async revealCard(
    code: string,
    playerId: string,
    cardIndex: number,
  ): Promise<PublicRoomState> {
    if (!supabase) {
      return localRoomBackend.revealCard(code, playerId, cardIndex);
    }

    const { data, error } = await supabase.rpc('reveal_card', {
      p_code: code,
      p_player_id: playerId,
      p_card_index: cardIndex,
    });
    throwIfError(error, 'Erro ao revelar carta.');
    return data as PublicRoomState;
  },

  async endTurn(code: string, playerId: string): Promise<PublicRoomState> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.endTurn(upper, playerId);
    }

    const { data, error } = await supabase.rpc('end_turn', {
      p_code: upper,
      p_player_id: playerId,
    });
    throwIfError(error, 'Erro ao encerrar turno.');
    return data as PublicRoomState;
  },

  async timeoutTurn(code: string, expectedTurnEndsAt: string): Promise<PublicRoomState> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.timeoutTurn(upper, expectedTurnEndsAt);
    }

    const { data, error } = await supabase.rpc('timeout_turn', {
      p_code: upper,
      p_expected_turn_ends_at: expectedTurnEndsAt,
    });
    throwIfError(error, 'Erro ao finalizar turno por tempo.');
    return data as PublicRoomState;
  },

  async submitHiddenBet(
    code: string,
    playerId: string,
    cardIndices: number[],
  ): Promise<PublicRoomState> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.submitHiddenBet(upper, playerId, cardIndices);
    }

    const { data, error } = await supabase.rpc('submit_hidden_bet', {
      p_code: upper,
      p_player_id: playerId,
      p_card_indices: cardIndices,
    });
    throwIfError(error, 'Erro ao registrar aposta escondida.');
    return data as PublicRoomState;
  },

  async updateRoomScoreboard(
    code: string,
    hostId: string,
    scoreboard: Record<string, PlayerScoreEntry>,
  ): Promise<PublicRoomState> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.updateRoomScoreboard(upper, hostId, scoreboard);
    }

    const { data, error } = await supabase.rpc('update_room_scoreboard', {
      p_code: upper,
      p_host_id: hostId,
      p_scoreboard: scoreboard,
    });
    throwIfError(error, 'Erro ao atualizar placar da sala.');
    return data as PublicRoomState;
  },

  async returnToLobby(code: string, hostId: string): Promise<PublicRoomState> {
    if (!supabase) {
      return localRoomBackend.returnToLobby(code, hostId);
    }

    const { data, error } = await supabase.rpc('return_to_lobby', {
      p_code: code,
      p_host_id: hostId,
    });
    throwIfError(error, 'Erro ao voltar para o lobby.');
    return data as PublicRoomState;
  },

  async leaveRoom(code: string, playerId: string): Promise<void> {
    const upper = code.trim().toUpperCase();
    if (!supabase) {
      return localRoomBackend.leaveRoom(upper, playerId);
    }

    const { error } = await supabase.rpc('leave_room', {
      p_code: upper,
      p_player_id: playerId,
    });
    if (error) {
      console.warn('Erro ao sair da sala:', error.message);
    }
  },

  subscribeRoom(
    code: string,
    onUpdate: (room: PublicRoomState) => void,
    onStatusChange?: (status: RealtimeChannelState) => void,
    onDeleted?: () => void,
  ): () => void {
    const upper = code.trim().toUpperCase();
    const client = supabase;
    if (!client) {
      onStatusChange?.('disconnected');
      return localRoomBackend.subscribeRoom(upper, onUpdate);
    }

    onStatusChange?.('reconnecting');

    const channel = client
      .channel(`room:${upper}:${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `code=eq.${upper}`,
        },
        (payload) => {
          const nextState = (payload.new as { state?: PublicRoomState })?.state;
          if (nextState) {
            onUpdate(nextState);
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'rooms',
          filter: `code=eq.${upper}`,
        },
        () => {
          onDeleted?.();
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          onStatusChange?.('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatusChange?.('disconnected');
        } else {
          onStatusChange?.('reconnecting');
        }
      });

    return () => {
      void client.removeChannel(channel);
    };
  },

  /**
   * Presença em tempo real (quem está online + qual carta cada jogador marcou no turno).
   * Usa Supabase Realtime Presence no modo online e BroadcastChannel no modo demo local.
   */
  subscribePresence(
    code: string,
    myPresence: PlayerPresence,
    onPresenceChange: (presenceMap: Record<string, PlayerPresence>) => void,
  ): {
    updatePresence: (patch: Partial<PlayerPresence>) => void;
    unsubscribe: () => void;
  } {
    const upper = code.trim().toUpperCase();
    let current = { ...myPresence, updatedAt: new Date().toISOString() };
    const client = supabase;

    if (!client) {
      const storageKey = `cs_demo_presence_${upper}`;
      const channelName = `cs_demo_presence_ch_${upper}`;
      const readAll = (): Record<string, PlayerPresence> => {
        try {
          const raw = localStorage.getItem(storageKey);
          return raw ? (JSON.parse(raw) as Record<string, PlayerPresence>) : {};
        } catch {
          return {};
        }
      };
      const writeMine = (next: PlayerPresence) => {
        const all = readAll();
        all[next.playerId] = next;
        localStorage.setItem(storageKey, JSON.stringify(all));
        onPresenceChange(all);
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel(channelName);
          ch.postMessage({ type: 'presence' });
          ch.close();
        }
      };

      writeMine(current);

      let ch: BroadcastChannel | null = null;
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel(channelName);
        ch.onmessage = () => onPresenceChange(readAll());
      }
      const onStorage = (e: StorageEvent) => {
        if (e.key === storageKey) onPresenceChange(readAll());
      };
      window.addEventListener('storage', onStorage);

      return {
        updatePresence: (patch) => {
          current = { ...current, ...patch, updatedAt: new Date().toISOString() };
          writeMine(current);
        },
        unsubscribe: () => {
          window.removeEventListener('storage', onStorage);
          ch?.close();
          const all = readAll();
          delete all[current.playerId];
          localStorage.setItem(storageKey, JSON.stringify(all));
        },
      };
    }

    const channel = client.channel(`presence:${upper}`, {
      config: {
        presence: {
          key: myPresence.playerId,
        },
      },
    });

    const syncState = () => {
      const rawState = channel.presenceState<PlayerPresence>();
      const nextMap: Record<string, PlayerPresence> = {};
      for (const [key, entries] of Object.entries(rawState)) {
        if (entries && entries.length > 0) {
          nextMap[key] = entries[entries.length - 1];
        }
      }
      onPresenceChange(nextMap);
    };

    channel
      .on('presence', { event: 'sync' }, syncState)
      .on('presence', { event: 'join' }, syncState)
      .on('presence', { event: 'leave' }, syncState)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void channel.track(current);
        }
      });

    return {
      updatePresence: (patch) => {
        current = { ...current, ...patch, updatedAt: new Date().toISOString() };
        void channel.track(current);
      },
      unsubscribe: () => {
        void channel.untrack();
        void client.removeChannel(channel);
      },
    };
  },
};
