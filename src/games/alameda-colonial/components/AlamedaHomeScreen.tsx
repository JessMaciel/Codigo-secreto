import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Clock,
  Compass,
  HelpCircle,
  KeyRound,
  PlusCircle,
  Users,
} from 'lucide-react';
import { ConnectionStatusBadge } from '../../../components/ConnectionStatusBadge';
import { LanguageSelector } from '../../../components/LanguageSelector';
import type { Translations, UILanguage } from '../../../i18n/translations';
import type { RealtimeChannelState } from '../../../services/roomService';
import type { AlamedaTranslations } from '../i18n/translations';
import type { AlamedaDuration, AlamedaSettings, AlamedaTimerPreset } from '../types';
import { AlamedaHowToPlayModal } from './AlamedaHowToPlayModal';

interface AlamedaHomeScreenProps {
  initialNickname: string;
  initialRoomCode: string | null;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  uiLanguage: UILanguage;
  t: Translations;
  at: AlamedaTranslations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onReconnectNow: () => Promise<void>;
  onBackToHub: () => void;
  onCreateRoom: (nickname: string, settings: AlamedaSettings) => Promise<void>;
  onJoinRoom: (nickname: string, roomCode: string) => Promise<void>;
}

const MAX_PLAYER_OPTIONS = [2, 3, 4, 5, 6];
const TIMER_OPTIONS: AlamedaTimerPreset[] = ['off', 'fast', 'normal'];

export function AlamedaHomeScreen({
  initialNickname,
  initialRoomCode,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  uiLanguage,
  t,
  at,
  onChangeUILanguage,
  onReconnectNow,
  onBackToHub,
  onCreateRoom,
  onJoinRoom,
}: AlamedaHomeScreenProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialRoomCode ? 'join' : 'create');
  const [nickname, setNickname] = useState(initialNickname);
  const [roomCode, setRoomCode] = useState(initialRoomCode ?? '');
  const [duration, setDuration] = useState<AlamedaDuration>('classic');
  const [maxPlayers, setMaxPlayers] = useState<number>(6);
  const [timerPreset, setTimerPreset] = useState<AlamedaTimerPreset>('off');
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const cleanName = nickname.trim();
    if (cleanName.length < 2) {
      setLocalError(t.errNickname);
      return;
    }
    if (tab === 'create') {
      await onCreateRoom(cleanName, { duration, maxPlayers, timerPreset });
    } else {
      const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleanCode.length < 4) {
        setLocalError(t.errRoomCode);
        return;
      }
      await onJoinRoom(cleanName, cleanCode);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between px-4 py-4 max-w-md mx-auto">
      <div className="space-y-4">
        {/* Topo: Voltar ao Hub, Idioma e Conexão */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1 rounded-full bg-slate-900 border border-slate-700 hover:border-slate-500 px-2.5 py-1 text-[11px] font-bold text-slate-200 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{at.backToHub}</span>
          </button>
          <div className="flex items-center gap-1.5">
            <LanguageSelector language={uiLanguage} t={t} onChange={onChangeUILanguage} />
            <ConnectionStatusBadge
              status={connectionStatus}
              isOnlineMode={isRealtimeOnline}
              reconnecting={reconnecting}
              t={t}
              onReconnectNow={onReconnectNow}
            />
          </div>
        </div>

        {/* Título */}
        <header className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/40">
            <Compass className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {at.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">{at.tagline}</p>
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => setHowToPlayOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 px-3.5 py-1.5 text-xs font-bold text-emerald-300 transition"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{at.howToPlay}</span>
            </button>
          </div>
        </header>

        {/* Formulário Criar / Entrar */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-4 shadow-xl"
        >
          <div className="space-y-1.5">
            <label htmlFor="alameda-nick" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              {t.yourNickname}
            </label>
            <input
              id="alameda-nick"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={t.nicknamePlaceholder}
              maxLength={18}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 focus:outline-none px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                tab === 'create'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t.createRoom}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('join')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                tab === 'join'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{t.join}</span>
            </button>
          </div>

          {tab === 'create' ? (
            <div className="space-y-3">
              {/* Duração */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  {at.durationLabel}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDuration('classic')}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      duration === 'classic'
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="text-xs font-black">{at.durationClassic}</div>
                    <div className="text-[10px] opacity-80 mt-0.5">{at.durationClassicDesc}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDuration('fast')}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      duration === 'fast'
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="text-xs font-black">{at.durationFast}</div>
                    <div className="text-[10px] opacity-80 mt-0.5">{at.durationFastDesc}</div>
                  </button>
                </div>
              </div>

              {/* Limite de jogadores (2 a 6) */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  {at.maxPlayersLabel}
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {MAX_PLAYER_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setMaxPlayers(n)}
                      className={`rounded-lg border py-1.5 text-xs font-black transition ${
                        maxPlayers === n
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800'
                      }`}
                    >
                      {n}P
                    </button>
                  ))}
                </div>
              </div>

              {/* Timer opcional */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  {t.timerLabel}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {TIMER_OPTIONS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTimerPreset(preset)}
                      className={`rounded-lg border py-1.5 text-[11px] font-bold transition ${
                        timerPreset === preset
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800'
                      }`}
                    >
                      {preset === 'off'
                        ? at.timerOff
                        : preset === 'fast'
                          ? at.timerFast60
                          : at.timerNormal90}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="alameda-code" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {t.roomCode}
              </label>
              <input
                id="alameda-code"
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder={t.roomCodePlaceholder}
                maxLength={6}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 focus:outline-none px-4 py-3 text-center text-2xl font-black tracking-[0.35em] uppercase text-emerald-300 placeholder:text-slate-600 placeholder:tracking-normal placeholder:text-sm"
              />
            </div>
          )}

          {localError && (
            <p className="text-xs font-semibold text-rose-400 text-center">{localError}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black py-3 text-sm transition shadow-lg"
          >
            {busy ? t.connecting : tab === 'create' ? t.createAndInvite : t.enterRoom}
          </button>
        </form>
      </div>

      <AlamedaHowToPlayModal
        open={howToPlayOpen}
        t={at}
        onClose={() => setHowToPlayOpen(false)}
      />
    </div>
  );
}
