import { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  HelpCircle,
  LogOut,
  Play,
  Users,
} from 'lucide-react';
import { ConnectionStatusBadge } from '../../../components/ConnectionStatusBadge';
import { InviteButton } from '../../../components/InviteButton';
import { LanguageSelector } from '../../../components/LanguageSelector';
import type { Translations, UILanguage } from '../../../i18n/translations';
import type { RealtimeChannelState } from '../../../services/roomService';
import { buildShareableRoomUrl } from '../../../utils/playerIdentity';
import type { AlamedaTranslations } from '../i18n/translations';
import type { AlamedaPlayer, AlamedaRoomState, AlamedaSettings, AlamedaTimerPreset } from '../types';
import { AlamedaHowToPlayModal } from './AlamedaHowToPlayModal';

interface AlamedaLobbyScreenProps {
  room: AlamedaRoomState;
  me: AlamedaPlayer;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  uiLanguage: UILanguage;
  t: Translations;
  at: AlamedaTranslations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onReconnectNow: () => Promise<void>;
  onUpdateSettings: (settings: AlamedaSettings) => Promise<void>;
  onStartMatch: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

const TIMER_OPTIONS: AlamedaTimerPreset[] = ['off', 'fast', 'normal'];

export function AlamedaLobbyScreen({
  room,
  me,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  uiLanguage,
  t,
  at,
  onChangeUILanguage,
  onReconnectNow,
  onUpdateSettings,
  onStartMatch,
  onLeaveRoom,
}: AlamedaLobbyScreenProps) {
  const [copied, setCopied] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const isHost = room.hostId === me.id;
  const canStart = room.players.length >= 2;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildShareableRoomUrl(room.code));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-dvh flex flex-col max-w-lg mx-auto px-3 py-3 pb-8 gap-3">
      {/* Topo */}
      <header className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              {at.title} • {at.lobbyTitle}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl font-black tracking-[0.2em] text-amber-400">
                {room.code}
              </span>
              <span className="text-xs text-slate-400">
                {at.waitingPlayers(room.players.length, room.settings.maxPlayers)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <LanguageSelector language={uiLanguage} t={t} onChange={onChangeUILanguage} />
            <ConnectionStatusBadge
              status={connectionStatus}
              isOnlineMode={isRealtimeOnline}
              reconnecting={reconnecting}
              t={t}
              onReconnectNow={onReconnectNow}
            />
            <button
              type="button"
              onClick={() => setHowToPlayOpen(true)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300"
              title={at.howToPlay}
              aria-label={at.howToPlay}
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void onLeaveRoom()}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300"
              title={t.leaveRoom}
              aria-label={t.leaveRoom}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 py-2 text-xs font-bold transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t.linkCopied : t.copyLink}</span>
          </button>
          <InviteButton roomCode={room.code} isOnlineMode={isRealtimeOnline} t={t} />
        </div>
      </header>

      {/* Configurações (Anfitrião) */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            {t.roomRules}
          </span>
          {isHost && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400">
              <Crown className="w-3.5 h-3.5" />
              {t.youAreHost}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!isHost || busy}
            onClick={() => void onUpdateSettings({ ...room.settings, duration: 'classic' })}
            className={`rounded-xl border p-2.5 text-left transition ${
              room.settings.duration === 'classic'
                ? 'bg-emerald-500/15 border-emerald-400 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400'
            }`}
          >
            <div className="text-xs font-black">{at.durationClassic}</div>
            <div className="text-[10px] opacity-80">{at.durationClassicDesc}</div>
          </button>
          <button
            type="button"
            disabled={!isHost || busy}
            onClick={() => void onUpdateSettings({ ...room.settings, duration: 'fast' })}
            className={`rounded-xl border p-2.5 text-left transition ${
              room.settings.duration === 'fast'
                ? 'bg-emerald-500/15 border-emerald-400 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400'
            }`}
          >
            <div className="text-xs font-black">{at.durationFast}</div>
            <div className="text-[10px] opacity-80">{at.durationFastDesc}</div>
          </button>
        </div>

        <div className="space-y-1.5">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            {t.timerLabel}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {TIMER_OPTIONS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={!isHost || busy}
                onClick={() => void onUpdateSettings({ ...room.settings, timerPreset: preset })}
                className={`rounded-lg border py-1.5 text-[11px] font-bold transition ${
                  room.settings.timerPreset === preset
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
      </section>

      {/* Lista de Jogadores */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
          <Users className="w-4 h-4 text-emerald-400" />
          <span>{at.waitingPlayers(room.players.length, room.settings.maxPlayers)}</span>
        </div>

        <ul className="space-y-1.5">
          {room.players.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-xl bg-slate-950 border border-slate-800 px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: p.color }}
                />
                <span className="text-sm font-bold text-white truncate">
                  {p.name} {p.id === me.id && <span className="text-emerald-400 text-xs">{t.youTag}</span>}
                </span>
              </div>
              {p.isHost && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
            </li>
          ))}
        </ul>

        {!canStart && (
          <p className="text-xs text-amber-300/90 text-center pt-1">{at.needTwoPlayers}</p>
        )}
      </section>

      {/* Botão Iniciar */}
      {isHost ? (
        <button
          type="button"
          disabled={!canStart || busy}
          onClick={() => void onStartMatch()}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black py-3.5 text-sm shadow-xl transition"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{at.startMatch}</span>
        </button>
      ) : (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3 text-center text-xs text-slate-400">
          {at.waitingForHost}
        </div>
      )}

      <AlamedaHowToPlayModal
        open={howToPlayOpen}
        t={at}
        onClose={() => setHowToPlayOpen(false)}
      />
    </div>
  );
}
