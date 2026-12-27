import { generateId } from '../game/engine';

const PLAYER_ID_KEY = 'codigo_secreto_player_id';
const PLAYER_NAME_KEY = 'codigo_secreto_player_name';

/**
 * Em modo demo local (sem Supabase configurado), usa sessionStorage para permitir
 * abrir várias abas no mesmo navegador como jogadores diferentes para testar.
 * Em produção com Supabase, usa localStorage para reconectar mesmo se fechar a aba no celular.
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
