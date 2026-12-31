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
import type { NebulosaTranslations } from '../i18n/translations';
import type {
  NebulosaPlayer,
  NebulosaRoomState,
  NebulosaSettings,
  NebulosaTimerPreset,
} from '../types';
import { NebulosaHowToPlayModal } from './NebulosaHowToPlayModal';

interface NebulosaLobbyScreenProps {
  room: NebulosaRoomState;
  me: NebulosaPlayer;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  uiLanguage: UILanguage;
  t: Translations;
  nt: NebulosaTranslations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onReconnectNow: () => Promise<void>;
  onUpdateSettings: (settings: NebulosaSettings) => Promise<void>;
  onStartMatch: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

const TIMERS: NebulosaTimerPreset[] = ['off', 'fast', 'normal'];

export function NebulosaLobbyScreen({
  room,
  me,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  uiLanguage,
  t,
  nt,
  onChangeUILanguage,
  onReconnectNow,
  onUpdateSettings,
  onStartMatch,
  onLeaveRoom,
}: NebulosaLobbyScreenProps) {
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
      <header className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
              {nt.title} • {nt.lobbyTitle}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl font-black tracking-[0.2em] text-amber-400">
                {room.code}
              </span>
              <span className="text-xs text-slate-400">
                {nt.waitingPlayers(room.players.length, room.settings.maxPlayers)}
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
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300"
              title={nt.howToPlay}
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void onLeaveRoom()}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300"
              title={t.leaveRoom}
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

      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            {t.timerLabel}
          </span>
          {isHost && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400">
              <Crown className="w-3.5 h-3.5" />
              {t.youAreHost}
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {TIMERS.map((preset) => (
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
                ? nt.timerOff
                : preset === 'fast'
                  ? nt.timerFast45
                  : nt.timerNormal75}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
          <Users className="w-4 h-4 text-sky-400" />
          <span>{nt.waitingPlayers(room.players.length, room.settings.maxPlayers)}</span>
        </div>

        <ul className="space-y-1.5">
          {room.players.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-xl bg-slate-950 border border-slate-800 px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                <span className="text-sm font-bold text-white truncate">
                  {p.name} {p.id === me.id && <span className="text-sky-400 text-xs">{t.youTag}</span>}
                </span>
              </div>
              {p.isHost && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
            </li>
          ))}
        </ul>

        {!canStart && (
          <p className="text-xs text-amber-300/90 text-center pt-1">{nt.needTwoPlayers}</p>
        )}
      </section>

      {isHost ? (
        <button
          type="button"
          disabled={!canStart || busy}
          onClick={() => void onStartMatch()}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black py-3.5 text-sm shadow-xl transition"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{nt.startMatch}</span>
        </button>
      ) : (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3 text-center text-xs text-slate-400">
          {nt.waitingForHost}
        </div>
      )}

      <NebulosaHowToPlayModal
        open={howToPlayOpen}
        nt={nt}
        onClose={() => setHowToPlayOpen(false)}
      />
    </div>
  );
}
