import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Clock,
  HelpCircle,
  KeyRound,
  PlusCircle,
  Rocket,
  Users,
} from 'lucide-react';
import { ConnectionStatusBadge } from '../../../components/ConnectionStatusBadge';
import { LanguageSelector } from '../../../components/LanguageSelector';
import type { Translations, UILanguage } from '../../../i18n/translations';
import type { RealtimeChannelState } from '../../../services/roomService';
import type { NebulosaTranslations } from '../i18n/translations';
import type { NebulosaSettings, NebulosaTimerPreset } from '../types';
import { NebulosaHowToPlayModal } from './NebulosaHowToPlayModal';

interface NebulosaHomeScreenProps {
  initialNickname: string;
  initialRoomCode: string | null;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  uiLanguage: UILanguage;
  t: Translations;
  nt: NebulosaTranslations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onReconnectNow: () => Promise<void>;
  onBackToHub: () => void;
  onCreateRoom: (nickname: string, settings: NebulosaSettings) => Promise<void>;
  onJoinRoom: (nickname: string, roomCode: string) => Promise<void>;
}

const MAX_PLAYERS = [2, 3, 4, 5];
const TIMERS: NebulosaTimerPreset[] = ['off', 'fast', 'normal'];

export function NebulosaHomeScreen({
  initialNickname,
  initialRoomCode,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  uiLanguage,
  t,
  nt,
  onChangeUILanguage,
  onReconnectNow,
  onBackToHub,
  onCreateRoom,
  onJoinRoom,
}: NebulosaHomeScreenProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialRoomCode ? 'join' : 'create');
  const [nickname, setNickname] = useState(initialNickname);
  const [roomCode, setRoomCode] = useState(initialRoomCode ?? '');
  const [maxPlayers, setMaxPlayers] = useState(5);
  const [timerPreset, setTimerPreset] = useState<NebulosaTimerPreset>('off');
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
      await onCreateRoom(cleanName, { maxPlayers, timerPreset });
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1 rounded-full bg-slate-900 border border-slate-700 hover:border-slate-500 px-2.5 py-1 text-[11px] font-bold text-slate-200 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{nt.backToHub}</span>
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

        <header className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/40">
            <Rocket className="w-6 h-6 text-sky-400" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {nt.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">{nt.tagline}</p>
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => setHowToPlayOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-sky-500/40 px-3.5 py-1.5 text-xs font-bold text-sky-300 transition"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{nt.howToPlay}</span>
            </button>
          </div>
        </header>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-4 shadow-xl"
        >
          <div className="space-y-1.5">
            <label htmlFor="neb-nick" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              {t.yourNickname}
            </label>
            <input
              id="neb-nick"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={t.nicknamePlaceholder}
              maxLength={18}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                tab === 'create'
                  ? 'bg-sky-500 text-slate-950 shadow'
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
                  ? 'bg-sky-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{t.join}</span>
            </button>
          </div>

          {tab === 'create' ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  {nt.maxPlayersLabel}
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {MAX_PLAYERS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setMaxPlayers(n)}
                      className={`rounded-lg border py-1.5 text-xs font-black transition ${
                        maxPlayers === n
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800'
                      }`}
                    >
                      {n}P
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  {t.timerLabel}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {TIMERS.map((preset) => (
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
                        ? nt.timerOff
                        : preset === 'fast'
                          ? nt.timerFast45
                          : nt.timerNormal75}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="neb-code" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {t.roomCode}
              </label>
              <input
                id="neb-code"
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder={t.roomCodePlaceholder}
                maxLength={6}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none px-4 py-3 text-center text-2xl font-black tracking-[0.35em] uppercase text-sky-300 placeholder:text-slate-600 placeholder:tracking-normal placeholder:text-sm"
              />
            </div>
          )}

          {localError && (
            <p className="text-xs font-semibold text-rose-400 text-center">{localError}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-black py-3 text-sm transition shadow-lg"
          >
            {busy ? t.connecting : tab === 'create' ? t.createAndInvite : t.enterRoom}
          </button>
        </form>
      </div>

      <NebulosaHowToPlayModal
        open={howToPlayOpen}
        nt={nt}
        onClose={() => setHowToPlayOpen(false)}
      />
    </div>
  );
}
