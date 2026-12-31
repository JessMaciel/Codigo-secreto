import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, BookOpen, Eye, Handshake, KeyRound, PlusCircle, Radio, ShieldAlert, Users } from 'lucide-react';
import { WORD_LANGUAGE_OPTIONS } from '../data/wordBanks';
import type { Translations, UILanguage } from '../i18n/translations';
import type { RealtimeChannelState } from '../services/roomService';
import type { RoomSettings, TimerPreset } from '../types/game';
import { ConnectionStatusBadge } from './ConnectionStatusBadge';
import { HowToPlayModal } from './HowToPlayModal';
import { LanguageSelector } from './LanguageSelector';

interface HomeScreenProps {
  initialNickname: string;
  initialRoomCode: string | null;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  uiLanguage: UILanguage;
  t: Translations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onReconnectNow: () => Promise<void>;
  onBackToHub?: () => void;
  onCreateRoom: (nickname: string, settings: RoomSettings) => Promise<void>;
  onJoinRoom: (nickname: string, roomCode: string) => Promise<void>;
}

const TEAM_LIMIT_OPTIONS: (number | null)[] = [null, 2, 3, 4];
const TIMER_OPTIONS: TimerPreset[] = ['off', 'fast', 'normal'];

export function HomeScreen({
  initialNickname,
  initialRoomCode,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  uiLanguage,
  t,
  onChangeUILanguage,
  onReconnectNow,
  onBackToHub,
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
    teamPlayerLimit: null,
    timerPreset: 'normal',
    duetMaxTurns: 9,
  });
  const [localError, setLocalError] = useState<string | null>(null);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);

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
      setLocalError(t.errNickname);
      return;
    }

    if (tab === 'create') {
      await onCreateRoom(trimmedName, settings);
    } else {
      const cleanedCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleanedCode.length < 4) {
        setLocalError(t.errRoomCode);
        return;
      }
      await onJoinRoom(trimmedName, cleanedCode);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between px-4 py-5 max-w-md mx-auto">
      <div className="space-y-4">
        {/* Barra superior com voltar ao Hub, idioma individual e status de conexão */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {onBackToHub && (
              <button
                type="button"
                onClick={onBackToHub}
                className="inline-flex items-center gap-1 rounded-full bg-slate-900 border border-slate-700 hover:border-slate-500 px-2.5 py-1 text-[11px] font-bold text-slate-200 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Hub</span>
              </button>
            )}
            <LanguageSelector language={uiLanguage} t={t} onChange={onChangeUILanguage} />
          </div>
          <ConnectionStatusBadge
            status={connectionStatus}
            isOnlineMode={isRealtimeOnline}
            reconnecting={reconnecting}
            t={t}
            onReconnectNow={onReconnectNow}
          />
        </div>
        <p className="text-[10px] text-slate-400 text-center -mt-2">{t.uiLanguageNote}</p>

        {/* Cabeçalho */}
        <header className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-300">
            <Eye className="w-3.5 h-3.5" />
            <span>Multiplayer</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            {t.appTitle}
          </h1>
          <p className="text-sm text-slate-400">{t.appTagline}</p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setHowToPlayOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 px-3.5 py-1.5 text-xs font-bold text-amber-300 transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t.howToPlay}</span>
            </button>
          </div>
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
              <span>{t.onlineBanner}</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{t.demoBanner}</span>
            </>
          )}
        </div>

        {/* Cartão principal */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="nickname" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
              {t.yourNickname}
            </label>
            <input
              id="nickname"
              type="text"
              maxLength={18}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={t.nicknamePlaceholder}
              autoComplete="nickname"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none px-3.5 py-3 text-base font-semibold text-white placeholder:text-slate-500"
            />
          </div>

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
              <span>{t.createRoom}</span>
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
              <span>{t.join}</span>
            </button>
          </div>

          {tab === 'create' ? (
            <div className="space-y-3">
              {/* Modo 2 equipes, 3 equipes ou Dupla */}
              <div className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  {t.gameMode}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, mode: '2teams' }))}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      settings.mode === '2teams'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1 font-extrabold text-xs">
                      <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{t.twoTeams}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 leading-tight">5×5 • 25</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, mode: '3teams' }))}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      settings.mode === '3teams'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1 font-extrabold text-xs">
                      <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="truncate">{t.threeTeams}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 leading-tight">6×6 • 36</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, mode: 'duet' }))}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      settings.mode === 'duet'
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1 font-extrabold text-xs">
                      <Handshake className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{t.duetMode}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 leading-tight">Co-op 5×5</p>
                  </button>
                </div>
              </div>

              {/* Idioma das cartas */}
              <div className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  {t.deckLanguageLabel}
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

              {/* Limite de jogadores (competitivo) OU Limite de turnos (Dupla) */}
              {settings.mode === 'duet' ? (
                <div className="space-y-1.5 rounded-xl bg-emerald-950/35 border border-emerald-500/40 p-3">
                  <span className="block text-xs font-bold text-emerald-200">{t.duetTurnsLabel}</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([9, 11] as const).map((turns) => {
                      const active = (settings.duetMaxTurns ?? 9) === turns;
                      return (
                        <button
                          key={turns}
                          type="button"
                          onClick={() => setSettings((s) => ({ ...s, duetMaxTurns: turns }))}
                          className={`rounded-lg border py-1.5 px-2 text-xs font-bold transition ${
                            active
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {turns === 9 ? t.duetTurns9 : t.duetTurns11}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200">{t.teamSettings}</span>
                    <span className="text-[10px] text-slate-400">{t.freeTeamsDesc}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {TEAM_LIMIT_OPTIONS.map((limit) => {
                      const active = (settings.teamPlayerLimit ?? null) === limit;
                      return (
                        <button
                          key={limit === null ? 'free' : limit}
                          type="button"
                          onClick={() => setSettings((s) => ({ ...s, teamPlayerLimit: limit }))}
                          className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {limit === null ? t.noLimit : t.playersPerTeam(limit)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Timer por turno */}
              <div className="space-y-1.5 rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200">{t.timerLabel}</span>
                  <span className="text-[10px] text-slate-400">
                    {(settings.timerPreset ?? 'normal') === 'fast'
                      ? t.timerFastDesc
                      : (settings.timerPreset ?? 'normal') === 'normal'
                        ? t.timerNormalDesc
                        : t.timerOff}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {TIMER_OPTIONS.map((preset) => {
                    const active = (settings.timerPreset ?? 'normal') === preset;
                    const label =
                      preset === 'off' ? t.timerOff : preset === 'fast' ? t.timerFast : t.timerNormal;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, timerPreset: preset }))}
                        className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {label}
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
                      <strong>{t.symmetricMode}</strong>
                      <span className="block text-slate-400">{t.symmetricModeDesc}</span>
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
                      <strong>{t.suddenDeath}</strong>
                      <span className="block text-slate-400">{t.suddenDeathDesc}</span>
                    </span>
                  </label>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="roomCode" className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                {t.roomCode}
              </label>
              <input
                id="roomCode"
                type="text"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder={t.roomCodePlaceholder}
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
            {busy ? t.connecting : tab === 'create' ? t.createAndInvite : t.enterRoom}
          </button>
        </form>
      </div>

      <footer className="text-center text-[11px] text-slate-500 pt-5">{t.footerNote}</footer>

      <HowToPlayModal open={howToPlayOpen} t={t} onClose={() => setHowToPlayOpen(false)} />
    </div>
  );
}
