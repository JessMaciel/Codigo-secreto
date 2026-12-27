import { generateId } from '../game/engine';
import type { PlayerRole, TeamId } from '../types/game';

const PLAYER_ID_KEY = 'codigo_secreto_player_id';
const PLAYER_NAME_KEY = 'codigo_secreto_player_name';
const SESSION_KEY = 'codigo_secreto_session';

export interface SavedSession {
  playerId: string;
  nickname: string;
  roomCode: string | null;
  team: TeamId | null;
  role: PlayerRole | null;
  updatedAt: string;
}

/**
 * Em modo demo local (sem Supabase configurado), usa sessionStorage para permitir
 * abrir várias abas no mesmo navegador como jogadores diferentes para testar.
 * Em produção com Supabase, usa localStorage para reconectar mesmo se o celular recarregar.
 */
export function getOrCreatePlayerId(useSessionForTesting = false): string {
  const storage = useSessionForTesting ? sessionStorage : localStorage;
  let id = storage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = generateId();
    storage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

export function getSavedNickname(): string {
  return localStorage.getItem(PLAYER_NAME_KEY) ?? '';
}

export function saveNickname(name: string): void {
  localStorage.setItem(PLAYER_NAME_KEY, name.trim());
}

export function getSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedSession;
  } catch {
    return null;
  }
}

export function saveSession(session: Omit<SavedSession, 'updatedAt'>): void {
  try {
    const payload: SavedSession = {
      ...session,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch {
    // ignora erro de quota
  }
}

export function clearSavedRoomSession(): void {
  try {
    const current = getSavedSession();
    if (!current) return;
    saveSession({
      ...current,
      roomCode: null,
      team: null,
      role: null,
    });
  } catch {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function getRoomCodeFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('sala') ?? params.get('room');
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return cleaned.length >= 4 ? cleaned.slice(0, 6) : null;
}

export function setRoomCodeInUrl(code: string | null): void {
  const url = new URL(window.location.href);
  if (code) {
    url.searchParams.set('sala', code.toUpperCase());
  } else {
    url.searchParams.delete('sala');
    url.searchParams.delete('room');
  }
  window.history.replaceState({}, '', url.toString());
}

export function buildShareableRoomUrl(code: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('sala', code.toUpperCase());
  return url.toString();
}
