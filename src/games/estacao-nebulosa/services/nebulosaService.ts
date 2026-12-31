import { generateRoomCode } from '../../../game/engine';
import type { RealtimeChannelState } from '../../../services/roomService';
import { isSupabaseConfigured, supabase } from '../../../services/supabaseClient';
import {
  addNebulosaPlayer,
  createNebulosaRoomState,
  removeNebulosaPlayer,
} from '../game/engine';
import type { NebulosaRoomState, NebulosaSettings } from '../types';

export const NEBULOSA_LOCAL_PREFIX = 'nebulosa_demo_room_';
const NEBULOSA_SESSION_KEY = 'estacao_nebulosa_session';

export interface NebulosaSavedSession {
  playerId: string;
  nickname: string;
  roomCode: string | null;
  updatedAt: string;
}

export function getNebulosaSavedSession(): NebulosaSavedSession | null {
  try {
    const raw = localStorage.getItem(NEBULOSA_SESSION_KEY);
    return raw ? (JSON.parse(raw) as NebulosaSavedSession) : null;
  } catch {
    return null;
  }
}

export function saveNebulosaSession(session: Omit<NebulosaSavedSession, 'updatedAt'>): void {
  try {
    localStorage.setItem(
      NEBULOSA_SESSION_KEY,
      JSON.stringify({ ...session, updatedAt: new Date().toISOString() }),
    );
  } catch {
    // ignore
  }
}

export function clearNebulosaSession(): void {
  try {
    const cur = getNebulosaSavedSession();
    if (!cur) return;
    saveNebulosaSession({ ...cur, roomCode: null });
  } catch {
    localStorage.removeItem(NEBULOSA_SESSION_KEY);
  }
}

const localListeners = new Map<string, Set<(state: NebulosaRoomState) => void>>();

function readLocal(code: string): NebulosaRoomState | null {
  try {
    const raw = localStorage.getItem(NEBULOSA_LOCAL_PREFIX + code.trim().toUpperCase());
    return raw ? (JSON.parse(raw) as NebulosaRoomState) : null;
  } catch {
    return null;
  }
}

function writeLocal(state: NebulosaRoomState): void {
  localStorage.setItem(NEBULOSA_LOCAL_PREFIX + state.code, JSON.stringify(state));
  localListeners.get(state.code)?.forEach((cb) => cb(state));
}

export const nebulosaService = {
  isRealtimeOnline(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  async createRoom(
    hostId: string,
    nickname: string,
    settings: NebulosaSettings,
  ): Promise<NebulosaRoomState> {
    if (!supabase) {
      let code = generateRoomCode();
      while (readLocal(code)) code = generateRoomCode();
      const initial = createNebulosaRoomState(code, hostId, nickname, settings);
      writeLocal(initial);
      return initial;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateRoomCode();
      const initial = createNebulosaRoomState(code, hostId, nickname, settings);
      const { data, error } = await supabase.rpc('create_nebulosa_room', {
        p_code: code,
        p_state: initial,
      });
      if (!error && data) return data as NebulosaRoomState;
      if (error && !error.message.toLowerCase().includes('duplicate')) {
        throw new Error(error.message);
      }
    }
    throw new Error('Não foi possível gerar um código de sala único.');
  },

  async getRoom(code: string): Promise<NebulosaRoomState | null> {
    const normalized = code.trim().toUpperCase();
    if (!supabase) return readLocal(normalized);

    const { data, error } = await supabase.rpc('get_room_info', { p_code: normalized });
    if (error || !data) return null;
    const info = data as { gameType?: string; state?: NebulosaRoomState };
    if (info.gameType !== 'estacao-nebulosa') return null;
    return info.state ?? null;
  },

  async joinRoom(code: string, playerId: string, nickname: string): Promise<NebulosaRoomState> {
    const current = await this.getRoom(code);
    if (!current) throw new Error('Sala de Estação Nebulosa não encontrada.');
    const next = addNebulosaPlayer(current, playerId, nickname);
    return this.updateState(current.code, next, current.version);
  },

  async leaveRoom(code: string, playerId: string): Promise<void> {
    try {
      const current = await this.getRoom(code);
      if (!current) return;
      const next = removeNebulosaPlayer(current, playerId);
      await this.updateState(current.code, next);
    } catch {
      // ignore
    }
  },

  async updateState(
    code: string,
    nextState: NebulosaRoomState,
    expectedVersion?: number,
  ): Promise<NebulosaRoomState> {
    const normalized = code.trim().toUpperCase();
    if (!supabase) {
      const existing = readLocal(normalized);
      if (!existing) throw new Error('Sala não encontrada.');
      if (expectedVersion !== undefined && existing.version !== expectedVersion) {
        return existing;
      }
      const saved: NebulosaRoomState = {
        ...nextState,
        version: (existing.version ?? 1) + 1,
        updatedAt: new Date().toISOString(),
      };
      writeLocal(saved);
      return saved;
    }

    const { data, error } = await supabase.rpc('update_nebulosa_state', {
      p_code: normalized,
      p_state: nextState,
      p_expected_version: expectedVersion ?? null,
    });
    if (error) throw new Error(error.message || 'Erro ao sincronizar sala.');
    return data as NebulosaRoomState;
  },

  subscribeRoom(
    code: string,
    onUpdate: (room: NebulosaRoomState) => void,
    onStatusChange?: (status: RealtimeChannelState) => void,
    onDeleted?: () => void,
  ): () => void {
    const normalized = code.trim().toUpperCase();
    if (!supabase) {
      onStatusChange?.('disconnected');
      if (!localListeners.has(normalized)) localListeners.set(normalized, new Set());
      localListeners.get(normalized)!.add(onUpdate);

      const handleStorage = (e: StorageEvent) => {
        if (e.key === NEBULOSA_LOCAL_PREFIX + normalized && e.newValue) {
          try {
            onUpdate(JSON.parse(e.newValue) as NebulosaRoomState);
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
      .channel(`nebulosa:${normalized}`)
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
          const row = payload.new as { game_type?: string; state?: NebulosaRoomState };
          if (row?.state && row.game_type === 'estacao-nebulosa') {
            onUpdate(row.state);
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') onStatusChange?.('connected');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatusChange?.('disconnected');
        }
      });

    return () => {
      void supabase?.removeChannel(channel);
    };
  },
};
