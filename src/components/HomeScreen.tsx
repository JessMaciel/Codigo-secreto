import { useEffect, useState, type FormEvent } from 'react';
import { Eye, KeyRound, PlusCircle, Radio, ShieldAlert, Users } from 'lucide-react';
import { WORD_LANGUAGE_OPTIONS } from '../data/wordBanks';
import type { RealtimeChannelState } from '../services/roomService';
import type { RoomSettings } from '../types/game';
import { ConnectionStatusBadge } from './ConnectionStatusBadge';

interface HomeScreenProps {
  initialNickname: string;
  initialRoomCode: string | null;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  onReconnectNow: () => Promise<void>;
  onCreateRoom: (nickname: string, settings: RoomSettings) => Promise<void>;
  onJoinRoom: (nickname: string, roomCode: string) => Promise<void>;
}

export function HomeScreen({
  initialNickname,
  initialRoomCode,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  onReconnectNow,
  onCreateRoom,
  onJoinRoom,
}: HomeScreenProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialRoomCode ? 'join' : 'create');
  const [nickname, setNickname] = useState(initialNickname);
  const [roomCode, setRoomCode] = useState(initialRoomCode ?? '');
  const [settings, setSettings] = useState<RoomSettings>({
    mode: '2teams',
    symmetric3Teams: false,
    suddenDeath3Teams: false,
    wordLanguage: 'pt',
  });
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode);
      setTab('join');
    }
  }, [initialRoomCode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const trimmedName = nickname.trim();
    if (trimmedName.length < 2) {
      setLocalError('Escolha um apelido com pelo menos 2 caracteres.');
      return;
    }

    if (tab === 'create') {
      await onCreateRoom(trimmedName, settings);
    } else {
      const cleanedCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleanedCode.length < 4) {
        setLocalError('Digite o código da sala (ex.: K7M4).');
        return;
      }
      await onJoinRoom(trimmedName, cleanedCode);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between px-4 py-6 max-w-md mx-auto">
      <div className="space-y-5">
        {/* Barra de status de conexão no topo */}
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-300">
            <Eye className="w-3.5 h-3.5" />
            <span>Código Secreto</span>
          </span>
          <ConnectionStatusBadge
            status={connectionStatus}
            isOnlineMode={isRealtimeOnline}
            reconnecting={reconnecting}
            onReconnectNow={onReconnectNow}
          />
        </div>

        {/* Cabeçalho */}
        <header className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            CÓDIGO <span className="text-amber-400">SECRETO</span>
          </h1>
          <p className="text-sm text-slate-400">
            Crie uma sala, compartilhe o link e jogue no celular em 2 ou 3 equipes — sem cadastro.
          </p>
        </header>

        {/* Status de conexão */}
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs ${
            isRealtimeOnline
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
          }`}
        >
          {isRealtimeOnline ? (
            <>
              <Radio className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>Servidor Online (Supabase Realtime)</strong> conectado. Qualquer jogador com o código ou link entra em tempo real.
              </span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Modo Demo Local:</strong> variáveis do Supabase ainda não configuradas. Você já pode testar abrindo 2 abas neste mesmo navegador!
              </span>
            </>
          )}
        </div>

        {/* Cartão principal */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4"
        >
          {/* Apelido */}
          <div className="space-y-1.5">
            <label htmlFor="nickname" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
              Seu Apelido
            </label>
            <input
              id="nickname"
              type="text"
              maxLength={18}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Ex.: Agente Ana"
              autoComplete="nickname"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none px-3.5 py-3 text-base font-semibold text-white placeholder:text-slate-500"
            />
          </div>

          {/* Alternador Criar / Entrar */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setTab('create');
                setLocalError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-bold transition ${
                tab === 'create'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Criar Sala</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('join');
                setLocalError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-bold transition ${
                tab === 'join'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Entrar</span>
            </button>
          </div>

          {tab === 'create' ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Modo da Partida
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, mode: '2teams' }))}
                    className={`rounded-xl border p-3 text-left transition ${
                      settings.mode === '2teams'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-extrabold text-sm">
                      <Users className="w-4 h-4 text-amber-400" />
                      <span>2 Equipes</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Clássico 5×5 (25 palavras) • 9/8 + 7 neutras + 1 assassino
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, mode: '3teams' }))}
                    className={`rounded-xl border p-3 text-left transition ${
                      settings.mode === '3teams'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-extrabold text-sm">
                      <Users className="w-4 h-4 text-emerald-400" />
                      <span>3 Equipes</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      6×6 (36 palavras) • Vermelha, Azul e Verde
                    </p>
                  </button>
                </div>
              </div>

              {/* Idioma das palavras */}
              <div className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Idioma das Palavras
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {WORD_LANGUAGE_OPTIONS.map((opt) => {
                    const active = (settings.wordLanguage ?? 'pt') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, wordLanguage: opt.id }))}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 px-2 text-xs font-bold transition ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                            : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span>{opt.flag}</span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {settings.mode === '3teams' && (
                <div className="space-y-2.5 rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.symmetric3Teams}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, symmetric3Teams: e.target.checked }))
                      }
                      className="mt-0.5 h-4 w-4 accent-amber-500 rounded"
                    />
                    <span className="text-xs text-slate-200 leading-snug">
                      <strong>Modo simétrico (9/9/9)</strong>
                      <span className="block text-slate-400">
                        9 palavras para cada equipe + 8 neutras + 1 assassino (padrão: 10/9/9 + 7 neutras).
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.suddenDeath3Teams}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, suddenDeath3Teams: e.target.checked }))
                      }
                      className="mt-0.5 h-4 w-4 accent-amber-500 rounded"
                    />
                    <span className="text-xs text-slate-200 leading-snug">
                      <strong>Morte súbita no assassino</strong>
                      <span className="block text-slate-400">
                        Se ligado, revelar o assassino encerra a partida na hora (padrão: elimina só a equipe e as outras 2 continuam).
                      </span>
                    </span>
                  </label>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="roomCode" className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Código da Sala
              </label>
              <input
                id="roomCode"
                type="text"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="Ex.: K7M4"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none px-4 py-3.5 text-center text-2xl font-black tracking-[0.35em] text-amber-300 uppercase placeholder:text-slate-600 placeholder:tracking-normal placeholder:text-base placeholder:font-semibold"
              />
            </div>
          )}

          {localError && (
            <p className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs font-medium text-rose-200">
              {localError}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] disabled:opacity-50 text-slate-950 font-black py-3.5 text-base shadow-lg shadow-amber-500/20 transition"
          >
            {busy ? 'Conectando...' : tab === 'create' ? 'Criar Sala e Convidar' : 'Entrar na Sala'}
          </button>
        </form>
      </div>

      <footer className="text-center text-[11px] text-slate-500 pt-6">
        380+ palavras em Português • Acessível para daltônicos • Mobile-first
      </footer>
    </div>
  );
}
