import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Eye,
  Flag,
  History,
  LogOut,
  RefreshCw,
  Send,
  Skull,
  Trophy,
  UserCheck,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getActiveTeam, getGridDimension, validateClueWord } from '../game/engine';
import { getTeamLabel, ROLE_VISUALS } from '../game/theme';
import type { RealtimeChannelState } from '../services/roomService';
import type {
  CardRole,
  ClueCount,
  Player,
  PlayerRole,
  PublicRoomState,
  RoomSettings,
  TeamId,
} from '../types/game';
import { buildShareableRoomUrl } from '../utils/playerIdentity';
import { BoardCard } from './BoardCard';
import { ClueHistoryModal } from './ClueHistoryModal';
import { ConnectionStatusBadge } from './ConnectionStatusBadge';
import { InviteButton } from './InviteButton';
import { NewRoundModal } from './NewRoundModal';
import { RoleIcon } from './RoleIcon';

interface GameBoardScreenProps {
  room: PublicRoomState;
  me: Player;
  /** Mapa secreto (preenchido APENAS para Espião Mestre ou fim da partida). */
  spymasterKey: CardRole[] | null;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  onReconnectNow: () => Promise<void>;
  onSubmitClue: (word: string, count: ClueCount) => Promise<void>;
  onRevealCard: (cardIndex: number) => Promise<void>;
  onEndTurn: () => Promise<void>;
  onStartNewRound: (settings: RoomSettings, shuffleTeams: boolean) => Promise<void>;
  onReturnToLobby: () => Promise<void>;
  onSelectRole: (team: TeamId | null, role: PlayerRole | null) => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

const CLUE_NUMBERS: ClueCount[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, null];

export function GameBoardScreen({
  room,
  me,
  spymasterKey,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  onReconnectNow,
  onSubmitClue,
  onRevealCard,
  onEndTurn,
  onStartNewRound,
  onReturnToLobby,
  onSelectRole,
  onLeaveRoom,
}: GameBoardScreenProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [newRoundOpen, setNewRoundOpen] = useState(false);
  const [rolePickerOpen, setRolePickerOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Estado do formulário do Espião Mestre
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState<ClueCount>(2);
  const [clueError, setClueError] = useState<string | null>(null);

  // Confirmação em 2 toques no celular para evitar cliques acidentais
  const [pendingCardIndex, setPendingCardIndex] = useState<number | null>(null);

  const isHost = room.hostId === me.id;
  const isFinished = room.status === 'finished';
  const isSpymaster = me.role === 'spymaster';
  const activeTeam = getActiveTeam(room);
  const activeVisual = ROLE_VISUALS[activeTeam];
  const gridDim = getGridDimension(room.settings.mode);

  const isMySpymasterTurn =
    !isFinished &&
    room.phase === 'spymaster' &&
    me.role === 'spymaster' &&
    me.team === activeTeam;

  const isMyOperativeTurn =
    !isFinished &&
    room.phase === 'operative' &&
    me.role === 'operative' &&
    me.team === activeTeam;

  // Mapa efetivo exibido nas cartas (SEMPRE null para Operativos durante a partida!)
  const effectiveKeyMap: CardRole[] | null = isFinished
    ? room.fullKeyMap
    : isSpymaster
      ? spymasterKey
      : null;

  const handleClueSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setClueError(null);
    const check = validateClueWord(clueWord);
    if (!check.ok) {
      setClueError(check.error);
      return;
    }
    await onSubmitClue(check.word, clueCount);
    setClueWord('');
  };

  const handleCardTap = async (index: number) => {
    if (!isMyOperativeTurn || busy) return;
    if (pendingCardIndex === index) {
      setPendingCardIndex(null);
      await onRevealCard(index);
    } else {
      setPendingCardIndex(index);
    }
  };

  const handleConfirmPending = async () => {
    if (pendingCardIndex === null || busy) return;
    const idx = pendingCardIndex;
    setPendingCardIndex(null);
    await onRevealCard(idx);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(buildShareableRoomUrl(room.code));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignora
    }
  };

  return (
    <div className="min-h-dvh flex flex-col max-w-4xl mx-auto px-1.5 sm:px-4 py-2 pb-6 gap-2">
      {/* Barra superior super compacta */}
      <header className="flex flex-wrap items-center justify-between gap-1.5 px-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 px-2 py-1.5 text-xs font-black tracking-widest text-amber-400"
            title="Copiar link da sala"
          >
            <span>{room.code}</span>
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
          </button>

          <ConnectionStatusBadge
            status={connectionStatus}
            isOnlineMode={isRealtimeOnline}
            reconnecting={reconnecting}
            onReconnectNow={onReconnectNow}
          />

          <button
            type="button"
            onClick={() => setRolePickerOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 px-2 py-1.5 text-[11px] font-semibold text-slate-200 truncate"
            title="Ver jogadores ou escolher equipe"
          >
            {isSpymaster ? (
              <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            ) : (
              <UserCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            )}
            <span className="truncate">
              {me.team && me.role
                ? `${ROLE_VISUALS[me.team].shortLabel} • ${isSpymaster ? 'Espião' : 'Oper.'}`
                : 'Equipe'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <InviteButton
            roomCode={room.code}
            isOnlineMode={isRealtimeOnline}
            compact
          />

          {/* Botão Lupa / Zoom vs Compacto */}
          <button
            type="button"
            onClick={() => setIsZoomed((z) => !z)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-bold transition ${
              isZoomed
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-slate-700'
            }`}
            title={isZoomed ? 'Voltar à visão compacta' : 'Ativar lupa para ler melhor'}
          >
            {isZoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isZoomed ? 'Compacto' : 'Lupa'}</span>
          </button>

          {/* Histórico de dicas */}
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="relative inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 px-2 py-1.5 text-xs font-bold text-slate-200"
            title="Histórico de dicas e legenda"
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            {room.clueHistory.length > 0 && (
              <span className="text-[10px] font-black text-amber-300">
                {room.clueHistory.length}
              </span>
            )}
          </button>

          {/* Nova partida (Host) */}
          {isHost && (
            <button
              type="button"
              onClick={() => setNewRoundOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-400/50 px-2 py-1.5 text-xs font-bold text-amber-300"
              title="Nova partida"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => void onLeaveRoom()}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-rose-500/50 px-2 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-rose-300"
            title="Sair da sala"
            aria-label="Sair da sala"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* Placar compacto das equipes */}
      <div className={`grid gap-1.5 px-1 ${room.turnOrder.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {room.turnOrder.map((teamId) => {
          const v = ROLE_VISUALS[teamId];
          const remaining = room.remainingCounts[teamId] ?? 0;
          const isEliminated = room.eliminatedTeams.includes(teamId);
          const isActive = !isFinished && activeTeam === teamId;
          const isWinner = isFinished && room.outcome?.winners.includes(teamId);

          return (
            <div
              key={teamId}
              className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 transition ${
                isEliminated
                  ? 'bg-zinc-950/80 border-zinc-800 text-zinc-500 line-through opacity-70'
                  : isActive || isWinner
                    ? `${v.bannerBg} ${v.bannerBorder} ring-2 ${v.ringClass} text-white`
                    : 'bg-slate-900/80 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md ${v.badgeBg} ${v.badgeText} shrink-0`}>
                  {isEliminated ? <Skull className="w-3 h-3" /> : <RoleIcon role={teamId} className="w-3 h-3" />}
                </span>
                <span className="text-[11px] sm:text-xs font-extrabold truncate">
                  {v.label}
                </span>
              </div>
              <span className="text-base sm:text-lg font-black tabular-nums leading-none">
                {remaining}
              </span>
            </div>
          );
        })}
      </div>

      {/* Banner de Status do Turno ou Fim de Jogo */}
      {isFinished && room.outcome ? (
        <div className="mx-1 rounded-2xl bg-gradient-to-r from-amber-500/20 via-amber-400/15 to-amber-500/20 border border-amber-400/60 p-3 text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 text-amber-300 font-black text-sm uppercase tracking-wider">
            <Trophy className="w-4 h-4" />
            <span>Fim de Partida</span>
          </div>
          <p className="text-sm sm:text-base font-bold text-white">{room.outcome.summary}</p>
          {isHost && (
            <button
              type="button"
              onClick={() => setNewRoundOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-4 py-2 text-xs sm:text-sm transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Nova Partida</span>
            </button>
          )}
        </div>
      ) : (
        <div className={`mx-1 rounded-xl border px-3 py-2 ${activeVisual.bannerBg} ${activeVisual.bannerBorder}`}>
          {room.phase === 'spymaster' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white">
                  <RoleIcon role={activeTeam} className="w-4 h-4 shrink-0" />
                  <span>
                    {isMySpymasterTurn
                      ? 'Sua vez! Envie uma dica para seus Operativos'
                      : `Vez do Espião Mestre (${getTeamLabel(activeTeam)})`}
                  </span>
                </div>
                {isSpymaster && (
                  <span className="shrink-0 rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                    MAPA ATIVO
                  </span>
                )}
              </div>

              {isMySpymasterTurn && (
                <form onSubmit={(e) => void handleClueSubmit(e)} className="space-y-2">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={clueWord}
                      onChange={(e) => {
                        // Impede espaços diretamente ao digitar no celular
                        setClueWord(e.target.value.replace(/\s+/g, ''));
                        setClueError(null);
                      }}
                      placeholder="1 palavra (sem espaços)"
                      maxLength={28}
                      className="flex-1 min-w-0 rounded-lg bg-slate-950/90 border border-slate-700 focus:border-amber-400 focus:outline-none px-3 py-2 text-sm font-bold uppercase text-white placeholder:normal-case placeholder:font-normal placeholder:text-slate-500"
                    />
                    <button
                      type="submit"
                      disabled={busy || !clueWord.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 px-3.5 py-2 text-xs sm:text-sm font-black text-slate-950 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar</span>
                    </button>
                  </div>

                  {/* Seletor rápido de número (0 a 9 ou ∞) */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    <span className="text-[10px] font-bold uppercase text-slate-300 mr-1 shrink-0">
                      Qtd:
                    </span>
                    {CLUE_NUMBERS.map((num) => {
                      const selected = clueCount === num;
                      return (
                        <button
                          key={num === null ? 'inf' : num}
                          type="button"
                          onClick={() => setClueCount(num)}
                          className={`min-w-[28px] h-7 rounded-md text-xs font-black transition shrink-0 ${
                            selected
                              ? 'bg-amber-400 text-slate-950 shadow'
                              : 'bg-slate-950/80 text-slate-300 border border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {num === null ? '∞' : num}
                        </button>
                      );
                    })}
                  </div>

                  {clueError && <p className="text-xs text-rose-300 font-semibold">{clueError}</p>}
                </form>
              )}
            </div>
          ) : (
            /* Fase dos Operativos */
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-black ${activeVisual.badgeBg} ${activeVisual.badgeText}`}>
                  <RoleIcon role={activeTeam} className="w-3.5 h-3.5" />
                  <span>{room.currentClue?.word ?? '—'}</span>
                  <span className="ml-0.5 rounded bg-black/25 px-1.5 py-0.5">
                    {room.currentClue?.count === null ? '∞' : room.currentClue?.count}
                  </span>
                </span>
                <div className="text-[11px] sm:text-xs text-slate-200 leading-tight">
                  <div className="font-bold">
                    {isMyOperativeTurn ? 'Toque em uma carta (2× confirma)' : `Operativos (${activeVisual.label})`}
                  </div>
                  <div className="text-slate-300/80">
                    Palpites:{' '}
                    {room.guessesRemaining === null
                      ? '∞ (ilimitado)'
                      : `${room.guessesRemaining} restante(s)${
                          room.currentClue?.count ? ` (dica ${room.currentClue.count} + 1 bônus)` : ''
                        }`}
                  </div>
                </div>
              </div>

              {isMyOperativeTurn && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setPendingCardIndex(null);
                    void onEndTurn();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-slate-600 px-2.5 py-1.5 text-xs font-bold text-white transition"
                >
                  <Flag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Encerrar turno</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Barra de confirmação explícita quando uma carta foi selecionada no 1º toque */}
      {isMyOperativeTurn && pendingCardIndex !== null && (
        <div className="mx-1 flex items-center justify-between gap-2 rounded-xl bg-amber-500/20 border border-amber-400 px-3 py-2">
          <span className="text-xs sm:text-sm font-bold text-amber-100 truncate">
            Revelar <strong className="text-white">{room.words[pendingCardIndex]}</strong>?
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPendingCardIndex(null)}
              className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmPending()}
              className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950"
            >
              Confirmar
            </button>
          </div>
        </div>
      )}

      {/* TABULEIRO 5x5 ou 6x6 (Compacto sem scroll lateral ou Lupa 3 colunas) */}
      <main className="flex-1 flex flex-col justify-center">
        <div
          className={`grid w-full ${
            isZoomed
              ? 'grid-cols-3 sm:grid-cols-4 gap-2 px-1'
              : gridDim === 6
                ? 'grid-cols-6 gap-1 sm:gap-2'
                : 'grid-cols-5 gap-1.5 sm:gap-2'
          }`}
        >
          {room.words.map((word, idx) => (
            <BoardCard
              key={`${room.roundNumber}-${idx}`}
              word={word}
              index={idx}
              gridDim={gridDim}
              isZoomed={isZoomed}
              isSpymaster={isSpymaster}
              isFinished={isFinished}
              secretRole={effectiveKeyMap ? effectiveKeyMap[idx] ?? null : null}
              revealed={room.revealed[String(idx)]}
              canGuess={isMyOperativeTurn && !busy}
              isPendingConfirm={pendingCardIndex === idx}
              onSelect={(cardIdx) => void handleCardTap(cardIdx)}
            />
          ))}
        </div>
      </main>

      {/* Rodapé discreto indicando visão e dica de lupa no 6x6 */}
      <footer className="flex items-center justify-between px-1 text-[10px] sm:text-xs text-slate-400">
        <span>
          {isSpymaster
            ? 'Visão do Espião Mestre (mapa secreto protegido)'
            : 'Visão do Operativo (mapa oculto)'}
        </span>
        {gridDim === 6 && !isZoomed && (
          <button
            type="button"
            onClick={() => setIsZoomed(true)}
            className="text-amber-300 font-semibold underline"
          >
            Palavras pequenas? Use a Lupa
          </button>
        )}
      </footer>

      {/* Modal de Histórico de Dicas e Legenda */}
      <ClueHistoryModal
        open={historyOpen}
        clues={room.clueHistory}
        is3Teams={room.settings.mode === '3teams'}
        onClose={() => setHistoryOpen(false)}
      />

      {/* Modal de Nova Partida (Host) */}
      {newRoundOpen && (
        <NewRoundModal
          open={newRoundOpen}
          currentSettings={room.settings}
          busy={busy}
          onClose={() => setNewRoundOpen(false)}
          onStartDirect={async (settings, shuffleTeams) => {
            await onStartNewRound(settings, shuffleTeams);
            setNewRoundOpen(false);
          }}
          onReturnToLobby={async () => {
            await onReturnToLobby();
            setNewRoundOpen(false);
          }}
        />
      )}

      {/* Modal de Jogadores / Entrada Tardia na Equipe */}
      {rolePickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4"
          onClick={() => setRolePickerOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[82vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <div className="flex items-center gap-2 font-bold text-slate-100">
                <Users className="w-4 h-4 text-amber-400" />
                <span>Jogadores na Sala ({room.players.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setRolePickerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-3">
              {room.turnOrder.map((teamId) => {
                const v = ROLE_VISUALS[teamId];
                const teamPlayers = room.players.filter((p) => p.team === teamId);
                const hasSpy = teamPlayers.some((p) => p.role === 'spymaster');
                const canClaimSpy = !hasSpy && me.role !== 'operative';

                return (
                  <div key={teamId} className={`rounded-xl border p-3 space-y-2 ${v.bannerBg} ${v.bannerBorder}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-sm text-white">
                        <RoleIcon role={teamId} className="w-4 h-4" />
                        <span>{getTeamLabel(teamId)}</span>
                      </div>
                      <div className="flex gap-1.5">
                        {canClaimSpy && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              await onSelectRole(teamId, 'spymaster');
                              setRolePickerOpen(false);
                            }}
                            className="rounded-md bg-amber-500 px-2 py-1 text-[11px] font-bold text-slate-950"
                          >
                            + Espião
                          </button>
                        )}
                        {!(me.team === teamId && me.role === 'operative') && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              await onSelectRole(teamId, 'operative');
                              setRolePickerOpen(false);
                            }}
                            className="rounded-md bg-slate-900 px-2 py-1 text-[11px] font-bold text-slate-100"
                          >
                            + Operativo
                          </button>
                        )}
                      </div>
                    </div>
                    <ul className="space-y-1 text-xs text-slate-200">
                      {teamPlayers.length === 0 ? (
                        <li className="text-slate-400 italic">Nenhum jogador</li>
                      ) : (
                        teamPlayers.map((p) => (
                          <li key={p.id} className="flex items-center justify-between">
                            <span>
                              {p.name} {p.id === me.id && <strong className="text-amber-300">(Você)</strong>}
                            </span>
                            <span className="text-[10px] uppercase font-bold opacity-80">
                              {p.role === 'spymaster' ? 'Espião' : 'Operativo'}
                            </span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                );
              })}
              <p className="text-[11px] text-slate-400">
                Por segurança, Operativos não podem virar Espião Mestre no meio de uma rodada em andamento.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
