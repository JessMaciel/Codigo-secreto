import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  Eye,
  Handshake,
  HelpCircle,
  LogOut,
  Play,
  Shuffle,
  UserCheck,
  Users,
} from 'lucide-react';
import { getLanguageLabel, WORD_LANGUAGE_OPTIONS } from '../data/wordBanks';
import { getTeamsForMode } from '../game/engine';
import { ROLE_VISUALS } from '../game/theme';
import type { Translations, UILanguage } from '../i18n/translations';
import type { RealtimeChannelState } from '../services/roomService';
import type {
  Player,
  PlayerPresence,
  PlayerRole,
  PublicRoomState,
  RoomSettings,
  TeamId,
  TimerPreset,
} from '../types/game';
import { buildShareableRoomUrl } from '../utils/playerIdentity';
import { ConnectionStatusBadge } from './ConnectionStatusBadge';
import { HowToPlayModal } from './HowToPlayModal';
import { InviteButton } from './InviteButton';
import { LanguageSelector } from './LanguageSelector';
import { RoleIcon } from './RoleIcon';

interface LobbyScreenProps {
  room: PublicRoomState;
  me: Player;
  presenceMap: Record<string, PlayerPresence>;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  uiLanguage: UILanguage;
  t: Translations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onReconnectNow: () => Promise<void>;
  onSelectRole: (team: TeamId | null, role: PlayerRole | null) => Promise<void>;
  onUpdateSettings: (settings: RoomSettings) => Promise<void>;
  onShufflePlayers: () => Promise<void>;
  onStartGame: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

const TEAM_LIMIT_OPTIONS: (number | null)[] = [null, 2, 3, 4];
const TIMER_OPTIONS: TimerPreset[] = ['off', 'fast', 'normal'];

export function LobbyScreen({
  room,
  me,
  presenceMap,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  uiLanguage,
  t,
  onChangeUILanguage,
  onReconnectNow,
  onSelectRole,
  onUpdateSettings,
  onShufflePlayers,
  onStartGame,
  onLeaveRoom,
}: LobbyScreenProps) {
  const [copied, setCopied] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const isHost = room.hostId === me.id;
  const isDuet = room.settings.mode === 'duet';
  const teams = getTeamsForMode(room.settings.mode);
  const unassigned = room.players.filter((p) => !p.team || !p.role);
  const teamLimit = room.settings.teamPlayerLimit ?? null;

  const shareUrl = buildShareableRoomUrl(room.code);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const getTeamName = (teamId: TeamId) => {
    const label =
      teamId === 'red' ? t.teamRed : teamId === 'blue' ? t.teamBlue : t.teamGreen;
    return t.teamPrefix(label);
  };

  const isPlayerOnline = (pid: string) => {
    const p = presenceMap[pid];
    return !p || p.status === 'online';
  };

  const readinessIssues: string[] = [];
  if (isDuet) {
    if (room.players.length !== 2) {
      readinessIssues.push(t.duetNeedTwoPlayers);
    }
  } else {
    for (const teamId of teams) {
      const teamPlayers = room.players.filter((p) => p.team === teamId);
      const hasSpy = teamPlayers.some((p) => p.role === 'spymaster');
      const hasOp = teamPlayers.some((p) => p.role === 'operative');
      if (!hasSpy || !hasOp) {
        const missing = [!hasSpy && t.spymaster, !hasOp && t.operatives].filter(Boolean).join(' & ');
        readinessIssues.push(`${getTeamName(teamId)}: ${t.missing} ${missing}`);
      }
    }
  }

  return (
    <div className="min-h-dvh flex flex-col max-w-2xl mx-auto px-3 sm:px-4 py-3 pb-28">
      {/* Barra de idioma, ajuda e conexão no topo */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <LanguageSelector language={uiLanguage} t={t} onChange={onChangeUILanguage} />
          <button
            type="button"
            onClick={() => setHowToPlayOpen(true)}
            className="inline-flex items-center justify-center rounded-full bg-slate-900 border border-slate-800 hover:border-amber-400/60 p-1.5 text-amber-300"
            title={t.howToPlay}
            aria-label={t.howToPlay}
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
        <ConnectionStatusBadge
          status={connectionStatus}
          isOnlineMode={isRealtimeOnline}
          reconnecting={reconnecting}
          t={t}
          onReconnectNow={onReconnectNow}
        />
      </div>

      {/* Topo da sala */}
      <header className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 sm:p-4 space-y-3 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {t.roomCode}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-2xl sm:text-3xl font-black tracking-[0.22em] text-amber-400">
                {room.code}
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                {t.playersCount(room.players.length)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onLeaveRoom()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.leaveRoom}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 py-2.5 text-xs font-bold text-slate-100 transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
            <span>{copied ? t.linkCopied : t.copyLink}</span>
          </button>

          <InviteButton
            roomCode={room.code}
            isOnlineMode={isRealtimeOnline}
            t={t}
            className="w-full"
          />
        </div>
      </header>

      {/* Configurações da Sala */}
      <section className="mt-3 rounded-2xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {t.roomRules}
          </span>
          {isHost && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
              <Crown className="w-3.5 h-3.5" /> {t.youAreHost}
            </span>
          )}
        </div>

        {isHost ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onUpdateSettings({ ...room.settings, mode: '2teams' })}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  room.settings.mode === '2teams'
                    ? 'bg-amber-500/15 border-amber-400 text-white'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                <div className="font-bold text-xs sm:text-sm">{t.twoTeams} (5×5)</div>
                <div className="text-[10px] opacity-80">25 • 9/8/7/1</div>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onUpdateSettings({ ...room.settings, mode: '3teams' })}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  room.settings.mode === '3teams'
                    ? 'bg-amber-500/15 border-amber-400 text-white'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                <div className="font-bold text-xs sm:text-sm">{t.threeTeams} (6×6)</div>
                <div className="text-[10px] opacity-80">
                  36 • {room.settings.symmetric3Teams ? '9/9/9/8/1' : '10/9/9/7/1'}
                </div>
              </button>
            </div>

            {/* Idioma das cartas */}
            <div className="grid grid-cols-3 gap-1.5">
              {WORD_LANGUAGE_OPTIONS.map((opt) => {
                const active = (room.settings.wordLanguage ?? 'pt') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onUpdateSettings({ ...room.settings, wordLanguage: opt.id })
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-1.5 px-2 text-xs font-bold transition ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span>{opt.flag}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Limite por equipe e Timer */}
            <div className="space-y-2 rounded-xl bg-slate-950/60 border border-slate-800 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-300">{t.teamLimitLabel}:</span>
                <div className="flex gap-1">
                  {TEAM_LIMIT_OPTIONS.map((limit) => {
                    const active = teamLimit === limit;
                    return (
                      <button
                        key={limit === null ? 'free' : limit}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void onUpdateSettings({ ...room.settings, teamPlayerLimit: limit })
                        }
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold transition ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {limit === null ? t.noLimit : limit}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-300">{t.timerLabel}:</span>
                <div className="flex gap-1">
                  {TIMER_OPTIONS.map((preset) => {
                    const active = (room.settings.timerPreset ?? 'normal') === preset;
                    const label =
                      preset === 'off' ? t.timerOff : preset === 'fast' ? t.timerFast : t.timerNormal;
                    return (
                      <button
                        key={preset}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void onUpdateSettings({ ...room.settings, timerPreset: preset })
                        }
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold transition ${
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
            </div>

            {room.settings.mode === '3teams' && (
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-xs text-slate-200 bg-slate-950/60 border border-slate-800 rounded-xl p-2.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={room.settings.symmetric3Teams}
                    onChange={(e) =>
                      void onUpdateSettings({
                        ...room.settings,
                        symmetric3Teams: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-amber-500 rounded"
                  />
                  <span>{t.symmetricMode}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={room.settings.suddenDeath3Teams}
                    onChange={(e) =>
                      void onUpdateSettings({
                        ...room.settings,
                        suddenDeath3Teams: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-amber-500 rounded"
                  />
                  <span>{t.suddenDeath}</span>
                </label>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-300">
            {room.settings.mode === '2teams' ? t.twoTeamsDesc : t.threeTeamsDesc} •{' '}
            {t.deckLanguageLabel}: <strong>{getLanguageLabel(room.settings.wordLanguage)}</strong> •{' '}
            {teamLimit === null ? t.freeTeams : t.playersPerTeam(teamLimit)}.
          </p>
        )}
      </section>

      {/* Escolha de Equipes e Papéis (ou Cartão Cooperativo no Modo Dupla) */}
      {isDuet ? (
        <section className="mt-4 space-y-3">
          <div className="rounded-2xl bg-emerald-950/35 border border-emerald-500/45 p-4 space-y-3">
            <div className="flex items-center gap-2 font-black text-emerald-200 text-sm">
              <Handshake className="w-5 h-5 text-emerald-400" />
              <span>{t.duetMode}</span>
            </div>
            <p className="text-xs text-emerald-100/85">{t.duetLobbyInfo}</p>

            {isHost && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/60 border border-slate-800 p-2.5">
                <span className="text-[11px] font-bold text-slate-300">{t.duetTurnsLabel}:</span>
                <div className="flex gap-1">
                  {([9, 11] as const).map((turns) => (
                    <button
                      key={turns}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void onUpdateSettings({ ...room.settings, duetMaxTurns: turns })
                      }
                      className={`rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                        (room.settings.duetMaxTurns ?? 9) === turns
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {turns}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {(['A', 'B'] as const).map((side, idx) => {
                const p = room.players.find((pl) => pl.duetSide === side) ?? room.players[idx];
                return (
                  <div
                    key={side}
                    className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 space-y-1"
                  >
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                      {t.duetSideLabel(side)}
                    </span>
                    {p ? (
                      <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isPlayerOnline(p.id) ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                          }`}
                        />
                        <span className="truncate">
                          {p.name} {p.id === me.id && <span className="text-amber-400">{t.youTag}</span>}
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">...</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {readinessIssues.length > 0 && (
            <div className="rounded-xl bg-amber-950/35 border border-amber-500/35 p-3 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{readinessIssues.join(' • ')}</span>
            </div>
          )}
        </section>
      ) : (
      <section className="mt-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-200">
            {t.chooseTeamAndRole}
          </h2>
          {me.team && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onSelectRole(null, null)}
              className="text-xs text-slate-400 hover:text-white underline"
            >
              {t.leaveTeam}
            </button>
          )}
        </div>

        <div className={`grid gap-3 ${teams.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {teams.map((teamId) => {
            const v = ROLE_VISUALS[teamId];
            const spymasters = room.players.filter((p) => p.team === teamId && p.role === 'spymaster');
            const operatives = room.players.filter((p) => p.team === teamId && p.role === 'operative');
            const totalInTeam = spymasters.length + operatives.length;
            const amISpy = me.team === teamId && me.role === 'spymaster';
            const amIOp = me.team === teamId && me.role === 'operative';
            const isTeamFull =
              teamLimit !== null &&
              me.team !== teamId &&
              totalInTeam >= teamLimit;
            const canJoinSpy = !amISpy && !isTeamFull && spymasters.length === 0;

            return (
              <div
                key={teamId}
                className={`rounded-2xl border p-3.5 flex flex-col gap-3 ${v.bannerBg} ${v.bannerBorder}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-black text-white">
                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg ${v.badgeBg}`}>
                      <RoleIcon role={teamId} className="w-4 h-4" />
                    </span>
                    <span>{getTeamName(teamId)}</span>
                  </div>
                  <span className="text-xs font-bold opacity-80">
                    {teamLimit !== null ? `${totalInTeam}/${teamLimit}` : `${totalInTeam}`} {v.symbol}
                  </span>
                </div>

                {/* Espiões Mestres */}
                <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-amber-400" /> {t.spymaster}
                    </span>
                    <span>{spymasters.length}/1</span>
                  </div>

                  {spymasters.length > 0 ? (
                    <ul className="space-y-1">
                      {spymasters.map((spy) => (
                        <li key={spy.id} className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-white">
                          <span className="flex items-center gap-1.5 truncate">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isPlayerOnline(spy.id) ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                              }`}
                            />
                            <span className="truncate">
                              {spy.name} {spy.id === me.id && <span className="text-amber-400">{t.youTag}</span>}
                            </span>
                          </span>
                          {spy.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500 italic">{t.noSpymasterYet}</p>
                  )}

                  {canJoinSpy && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onSelectRole(teamId, 'spymaster')}
                      className={`w-full rounded-lg py-1.5 text-xs font-extrabold transition ${v.badgeBg} ${v.badgeText} hover:brightness-110`}
                    >
                      {t.joinAsSpymaster}
                    </button>
                  )}
                </div>

                {/* Operativos */}
                <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-2.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-sky-300" /> {t.operatives}
                      </span>
                      <span>{operatives.length}</span>
                    </div>

                    {operatives.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">{t.noOperativeYet}</p>
                    ) : (
                      <ul className="space-y-1">
                        {operatives.map((op) => (
                          <li
                            key={op.id}
                            className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-100"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  isPlayerOnline(op.id) ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                                }`}
                              />
                              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-800 text-[9px] font-black text-slate-200 shrink-0">
                                {op.name.slice(0, 1).toUpperCase()}
                              </span>
                              <span className="truncate">
                                {op.name} {op.id === me.id && <span className="text-amber-400">{t.youTag}</span>}
                              </span>
                            </span>
                            {op.isHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {!amIOp && !isTeamFull && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onSelectRole(teamId, 'operative')}
                      className="w-full rounded-lg bg-slate-800 hover:bg-slate-700 py-1.5 text-xs font-bold text-white transition"
                    >
                      {t.joinAsOperative}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Jogadores ainda sem equipe */}
        {unassigned.length > 0 && (
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              <Users className="w-3.5 h-3.5" />
              <span>{t.waitingChoice} ({unassigned.length})</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {unassigned.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200"
                >
                  {p.name}
                  {p.id === me.id && <span className="text-amber-400">{t.youTag}</span>}
                  {p.isHost && <Crown className="w-3 h-3 text-amber-400" />}
                </span>
              ))}
            </div>
          </div>
        )}

        {readinessIssues.length > 0 && (
          <div className="rounded-xl bg-amber-950/35 border border-amber-500/35 p-3 text-xs text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">{t.incompleteTeams}</p>
              <p className="text-amber-200/80">{readinessIssues.join(' • ')}</p>
            </div>
          </div>
        )}
      </section>
      )}

      {/* Barra fixa inferior */}
      <div className="fixed bottom-0 inset-x-0 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 p-3">
        <div className="max-w-2xl mx-auto">
          {isHost ? (
            <div className={isDuet ? 'grid grid-cols-1' : 'grid grid-cols-[auto_1fr] gap-2'}>
              {!isDuet && (
                <button
                  type="button"
                  disabled={busy || room.players.length < 2}
                  onClick={() => void onShufflePlayers()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-3.5 py-3 text-xs sm:text-sm font-bold text-slate-100 transition"
                >
                  <Shuffle className="w-4 h-4 text-amber-400" />
                  <span>{t.shuffle}</span>
                </button>
              )}

              <button
                type="button"
                disabled={busy || (isDuet && room.players.length !== 2)}
                onClick={() => void onStartGame()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 py-3 text-sm sm:text-base font-black text-slate-950 shadow-lg shadow-amber-500/20 transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{busy ? t.starting : t.startGame}</span>
              </button>
            </div>
          ) : (
            <div className="text-center py-2 text-xs sm:text-sm text-slate-300 font-medium">
              {t.waitingHost}
            </div>
          )}
        </div>
      </div>

      <HowToPlayModal open={howToPlayOpen} t={t} onClose={() => setHowToPlayOpen(false)} />
    </div>
  );
}
