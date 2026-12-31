import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Compass,
  Grid2x2,
  KeyRound,
  Rocket,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Translations, UILanguage } from '../i18n/translations';
import { getAlamedaTranslations } from '../games/alameda-colonial/i18n/translations';
import { getNebulosaTranslations } from '../games/estacao-nebulosa/i18n/translations';
import type { GameType } from '../games/alameda-colonial/types';
import type { RealtimeChannelState } from '../services/roomService';
import { isSoundMuted, setSoundMuted } from '../utils/soundEffects';
import { ConnectionStatusBadge } from './ConnectionStatusBadge';
import { LanguageSelector } from './LanguageSelector';

interface GameHubScreenProps {
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  uiLanguage: UILanguage;
  t: Translations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onReconnectNow: () => Promise<void>;
  onSelectGame: (game: GameType) => void;
  onQuickJoinRoom: (roomCode: string) => Promise<void>;
}

export function GameHubScreen({
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  uiLanguage,
  t,
  onChangeUILanguage,
  onReconnectNow,
  onSelectGame,
  onQuickJoinRoom,
}: GameHubScreenProps) {
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [quickCode, setQuickCode] = useState('');
  const at = getAlamedaTranslations(uiLanguage);
  const nt = getNebulosaTranslations(uiLanguage);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const handleQuickJoin = async (e: FormEvent) => {
    e.preventDefault();
    const clean = quickCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 4) return;
    await onQuickJoinRoom(clean);
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between px-4 py-4 max-w-lg mx-auto gap-4">
      {/* Barra superior compacta: Idioma, Som e Status de Conexão */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LanguageSelector language={uiLanguage} t={t} onChange={onChangeUILanguage} />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleMute}
            className="inline-flex items-center justify-center rounded-full bg-slate-900 border border-slate-700 p-1.5 text-slate-300 hover:text-white"
            aria-label="Sound"
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-slate-500" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
            )}
          </button>
          <ConnectionStatusBadge
            status={connectionStatus}
            isOnlineMode={isRealtimeOnline}
            reconnecting={reconnecting}
            t={t}
            onReconnectNow={onReconnectNow}
          />
        </div>
      </div>

      {/* Cabeçalho do Hub */}
      <div className="space-y-4">
        <header className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Multiplayer Mobile-First</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            {at.hubTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
            {at.hubSubtitle}
          </p>
        </header>

        {/* Entrada rápida por código (detecta automaticamente o jogo da sala) */}
        <form
          onSubmit={(e) => void handleQuickJoin(e)}
          className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 flex items-center gap-2"
        >
          <KeyRound className="w-4 h-4 text-amber-400 shrink-0 ml-1" />
          <input
            type="text"
            value={quickCode}
            onChange={(e) => setQuickCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder={at.hubQuickJoin}
            maxLength={6}
            className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-bold tracking-wider uppercase text-white placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || quickCode.trim().length < 4}
            className="rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black px-3 py-1.5 text-xs transition shrink-0"
          >
            {at.hubQuickJoinBtn}
          </button>
        </form>

        {/* Cards dos Jogos */}
        <div className="space-y-3">
          {/* Card 1: Código Secreto */}
          <button
            type="button"
            onClick={() => onSelectGame('codigo-secreto')}
            className="w-full text-left group rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950/40 border border-slate-700/80 hover:border-amber-400/70 p-4 shadow-xl transition active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                  <Grid2x2 className="w-6 h-6 text-amber-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-black text-white tracking-tight">
                      {t.appTitle}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                      <Users className="w-3 h-3 text-amber-400" />
                      {at.hubPlayersBadgeCS}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {at.hubCodigoSecretoDesc}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-xl bg-amber-500 group-hover:bg-amber-400 text-slate-950 font-black px-3 py-2 text-xs shrink-0 transition">
                <span>{at.hubPlayBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          {/* Card 2: Alameda Colonial */}
          <button
            type="button"
            onClick={() => onSelectGame('alameda-colonial')}
            className="w-full text-left group rounded-2xl bg-gradient-to-br from-slate-900 via-emerald-950/35 to-amber-950/40 border border-emerald-500/40 hover:border-emerald-400 p-4 shadow-xl transition active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center shrink-0">
                  <Compass className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-black text-white tracking-tight">
                      {at.title}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                      <Users className="w-3 h-3 text-emerald-400" />
                      {at.hubPlayersBadge2to6}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {at.hubAlamedaDesc}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 group-hover:bg-emerald-400 text-slate-950 font-black px-3 py-2 text-xs shrink-0 transition">
                <span>{at.hubPlayBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          {/* Card 3: Estação Nebulosa */}
          <button
            type="button"
            onClick={() => onSelectGame('estacao-nebulosa')}
            className="w-full text-left group rounded-2xl bg-gradient-to-br from-slate-900 via-sky-950/40 to-purple-950/40 border border-sky-500/40 hover:border-sky-400 p-4 shadow-xl transition active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shrink-0">
                  <Rocket className="w-6 h-6 text-sky-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-black text-white tracking-tight">
                      {nt.title}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-950 border border-sky-500/40 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                      <Users className="w-3 h-3 text-sky-400" />
                      {nt.hubPlayersBadge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {nt.hubDesc}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-xl bg-sky-500 group-hover:bg-sky-400 text-slate-950 font-black px-3 py-2 text-xs shrink-0 transition">
                <span>{at.hubPlayBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        </div>
      </div>

      <footer className="text-center text-[11px] text-slate-500 pt-2">
        PT • EN • FR &bull; Supabase Realtime &bull; Mobile-first
      </footer>
    </div>
  );
}
