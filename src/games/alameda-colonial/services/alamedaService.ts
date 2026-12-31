import { generateRoomCode } from '../../../game/engine';
import type { RealtimeChannelState } from '../../../services/roomService';
import { isSupabaseConfigured, supabase } from '../../../services/supabaseClient';
import {
  addAlamedaPlayer,
  createAlamedaRoomState,
  removeAlamedaPlayer,
} from '../game/engine';
import type { AlamedaRoomState, AlamedaSettings, GameType } from '../types';

const LOCAL_PREFIX = 'alameda_demo_room_';
const ALAMEDA_SESSION_KEY = 'alameda_colonial_session';

export interface AlamedaSavedSession {
  playerId: string;
  nickname: string;
  roomCode: string | null;
  updatedAt: string;
}

export function getAlamedaSavedSession(): AlamedaSavedSession | null {
  try {
    const raw = localStorage.getItem(ALAMEDA_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AlamedaSavedSession;
  } catch {
    return null;
  }
}

export function saveAlamedaSession(session: Omit<AlamedaSavedSession, 'updatedAt'>): void {
  try {
    localStorage.setItem(
      ALAMEDA_SESSION_KEY,
      JSON.stringify({ ...session, updatedAt: new Date().toISOString() }),
    );
  } catch {
    // ignore
  }
}

export function clearAlamedaSession(): void {
  try {
    const current = getAlamedaSavedSession();
    if (!current) return;
    saveAlamedaSession({ ...current, roomCode: null });
  } catch {
    localStorage.removeItem(ALAMEDA_SESSION_KEY);
  }
}

// Local Demo Store helpers
const localListeners = new Map<string, Set<(state: AlamedaRoomState) => void>>();

function readLocal(code: string): AlamedaRoomState | null {
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + code.trim().toUpperCase());
    return raw ? (JSON.parse(raw) as AlamedaRoomState) : null;
  } catch {
    return null;
  }
}

function writeLocal(state: AlamedaRoomState): void {
  const key = LOCAL_PREFIX + state.code;
  localStorage.setItem(key, JSON.stringify(state));
  const listeners = localListeners.get(state.code);
  if (listeners) {
    listeners.forEach((cb) => cb(state));
  }
}

/**
 * Detecta automaticamente qual jogo pertence a um código de sala (`?sala=CODIGO`),
 * tanto no Supabase (via RPC `get_room_info`) quanto no Modo Demo Local.
 */
export async function detectRoomGameType(code: string): Promise<GameType | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  if (supabase) {
    const { data, error } = await supabase.rpc('get_room_info', { p_code: normalized });
    if (!error && data && typeof data === 'object' && 'gameType' in data) {
      const gt = (data as { gameType?: string }).gameType;
      if (gt === 'alameda-colonial') return 'alameda-colonial';
      if (gt === 'estacao-nebulosa') return 'estacao-nebulosa';
      return 'codigo-secreto';
    }
    return null;
  }

  // Modo Demo Local: verifica os 3 stores
  if (localStorage.getItem('nebulosa_demo_room_' + normalized)) {
    return 'estacao-nebulosa';
  }
  if (localStorage.getItem(LOCAL_PREFIX + normalized)) {
    return 'alameda-colonial';
  }
  if (localStorage.getItem('cs_demo_room_public_' + normalized)) {
    return 'codigo-secreto';
  }
  return null;
}

export const alamedaService = {
  isRealtimeOnline(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  async createRoom(
    hostId: string,
    nickname: string,
    settings: AlamedaSettings,
  ): Promise<AlamedaRoomState> {
    if (!supabase) {
      let code = generateRoomCode();
      while (readLocal(code)) {
        code = generateRoomCode();
      }
      const initial = createAlamedaRoomState(code, hostId, nickname, settings);
      writeLocal(initial);
      return initial;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateRoomCode();
      const initial = createAlamedaRoomState(code, hostId, nickname, settings);
      const { data, error } = await supabase.rpc('create_alameda_room', {
        p_code: code,
        p_state: initial,
      });
      if (!error && data) {
        return data as AlamedaRoomState;
      }
      if (error && !error.message.toLowerCase().includes('duplicate')) {
        throw new Error(error.message);
      }
    }
    throw new Error('Não foi possível gerar um código de sala único.');
  },

  async getRoom(code: string): Promise<AlamedaRoomState | null> {
    const normalized = code.trim().toUpperCase();
    if (!supabase) {
      return readLocal(normalized);
    }
    const { data, error } = await supabase.rpc('get_room_info', { p_code: normalized });
    if (error || !data) return null;
    const info = data as { gameType?: string; state?: AlamedaRoomState };
    if (info.gameType !== 'alameda-colonial') return null;
    return info.state ?? null;
  },

  async joinRoom(code: string, playerId: string, nickname: string): Promise<AlamedaRoomState> {
    const current = await this.getRoom(code);
    if (!current) {
      throw new Error('Sala de Alameda Colonial não encontrada.');
    }
    const next = addAlamedaPlayer(current, playerId, nickname);
    return this.updateState(current.code, next, current.version);
  },

  async leaveRoom(code: string, playerId: string): Promise<void> {
    try {
      const current = await this.getRoom(code);
      if (!current) return;
      const next = removeAlamedaPlayer(current, playerId);
      await this.updateState(current.code, next);
    } catch {
      // silencioso ao sair
    }
  },

  async updateState(
    code: string,
    nextState: AlamedaRoomState,
    expectedVersion?: number,
  ): Promise<AlamedaRoomState> {
    const normalized = code.trim().toUpperCase();
    if (!supabase) {
      const existing = readLocal(normalized);
      if (!existing) throw new Error('Sala não encontrada.');
      if (expectedVersion !== undefined && existing.version !== expectedVersion) {
        return existing;
      }
      const saved: AlamedaRoomState = {
        ...nextState,
        version: (existing.version ?? 1) + 1,
        updatedAt: new Date().toISOString(),
      };
      writeLocal(saved);
      return saved;
    }

    const { data, error } = await supabase.rpc('update_alameda_state', {
      p_code: normalized,
      p_state: nextState,
      p_expected_version: expectedVersion ?? null,
    });
    if (error) {
      throw new Error(error.message || 'Erro ao sincronizar estado da sala.');
    }
    return data as AlamedaRoomState;
  },

  subscribeRoom(
    code: string,
    onUpdate: (room: AlamedaRoomState) => void,
    onStatusChange?: (status: RealtimeChannelState) => void,
    onDeleted?: () => void,
  ): () => void {
    const normalized = code.trim().toUpperCase();
    if (!supabase) {
      onStatusChange?.('disconnected');
      if (!localListeners.has(normalized)) {
        localListeners.set(normalized, new Set());
      }
      localListeners.get(normalized)!.add(onUpdate);

      const handleStorage = (e: StorageEvent) => {
        if (e.key === LOCAL_PREFIX + normalized && e.newValue) {
          try {
            onUpdate(JSON.parse(e.newValue) as AlamedaRoomState);
          } catch {
            // ignore
          }
        }
      };
      window.addEventListener('storage', handleStorage);

      return () => {
        localListeners.get(normalized)?.delete(onUpdate);
        window.removeEventListener('storage', handleStorage);
      };
    }

    onStatusChange?.('reconnecting');
    const channel = supabase
      .channel(`alameda:${normalized}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `code=eq.${normalized}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            onDeleted?.();
            return;
          }
          const row = payload.new as { game_type?: string; state?: AlamedaRoomState };
          if (row?.state && row.game_type === 'alameda-colonial') {
            onUpdate(row.state);
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          onStatusChange?.('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatusChange?.('disconnected');
        }
      });

    return () => {
      void supabase?.removeChannel(channel);
    };
  },
};
