import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Eye,
  EyeOff,
  Flag,
  Handshake,
  HelpCircle,
  History,
  Lock,
  LogOut,
  RefreshCw,
  Send,
  Skull,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { resolveCardWord } from '../data/wordBanks';
import {
  getActiveTeam,
  getGridDimension,
  getMaxHiddenBetsForClue,
  validateClueWord,
} from '../game/engine';
import { ROLE_VISUALS } from '../game/theme';
import type { Translations, UILanguage } from '../i18n/translations';
import type { RealtimeChannelState } from '../services/roomService';
import type {
  CardRole,
  ClueCount,
  GameActionEvent,
  NewRoundMode,
  Player,
  PlayerPresence,
  PlayerRole,
  PublicRoomState,
  RoomSettings,
  TeamId,
} from '../types/game';
import { buildShareableRoomUrl } from '../utils/playerIdentity';
import { isSoundMuted, setSoundMuted, soundEffects } from '../utils/soundEffects';
import { BoardCard, type HiddenBetMarker } from './BoardCard';
import { ClueHistoryModal } from './ClueHistoryModal';
import { ConnectionStatusBadge } from './ConnectionStatusBadge';
import { HowToPlayModal } from './HowToPlayModal';
import { InviteButton } from './InviteButton';
import { LanguageSelector } from './LanguageSelector';
import { MatchRanking } from './MatchRanking';
import { NewRoundModal } from './NewRoundModal';
import { RoleIcon } from './RoleIcon';

interface GameBoardScreenProps {
  room: PublicRoomState;
  me: Player;
  presenceMap: Record<string, PlayerPresence>;
  myMarkedCard: number | null;
  spymasterKey: CardRole[] | null;
  isRealtimeOnline: boolean;
  connectionStatus: RealtimeChannelState;
  reconnecting: boolean;
  busy: boolean;
  uiLanguage: UILanguage;
  t: Translations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onReconnectNow: () => Promise<void>;
  onMarkCard: (cardIndex: number | null) => void;
  onSubmitClue: (word: string, count: ClueCount) => Promise<void>;
  onRevealCard: (cardIndex: number) => Promise<void>;
  onEndTurn: () => Promise<void>;
  onTimeoutTurn: (expectedTurnEndsAt: string) => Promise<void>;
  onSubmitHiddenBet: (cardIndices: number[]) => Promise<void>;
  onResetScoreboard: () => Promise<void>;
  onStartNewRound: (settings: RoomSettings, roundMode: NewRoundMode) => Promise<void>;
  onReturnToLobby: () => Promise<void>;
  onSelectRole: (team: TeamId | null, role: PlayerRole | null) => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

const CLUE_NUMBERS: ClueCount[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, null];
const CONFETTI_COLORS = ['bg-amber-400', 'bg-rose-500', 'bg-sky-400', 'bg-emerald-400', 'bg-white'];

export function GameBoardScreen({
  room,
  me,
  presenceMap,
  myMarkedCard,
  spymasterKey,
  isRealtimeOnline,
  connectionStatus,
  reconnecting,
  busy,
  uiLanguage,
  t,
  onChangeUILanguage,
  onReconnectNow,
  onMarkCard,
  onSubmitClue,
  onRevealCard,
  onEndTurn,
  onTimeoutTurn,
  onSubmitHiddenBet,
  onResetScoreboard,
  onStartNewRound,
  onReturnToLobby,
  onSelectRole,
  onLeaveRoom,
}: GameBoardScreenProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [newRoundOpen, setNewRoundOpen] = useState(false);
  const [rolePickerOpen, setRolePickerOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [duetViewEndMap, setDuetViewEndMap] = useState<'A' | 'B'>('A');
  const [duetRevealMyMap, setDuetRevealMyMap] = useState(false);
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());

  // Estado do formulário do Espião Mestre
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState<ClueCount>(2);
  const [clueError, setClueError] = useState<string | null>(null);

  // Overlays e animações
  const [turnBannerTeam, setTurnBannerTeam] = useState<TeamId | null>(null);
  const [actionFlash, setActionFlash] = useState<GameActionEvent | null>(null);
  const [cardAnims, setCardAnims] = useState<Record<number, 'flip' | 'shake'>>({});
  const [showConfetti, setShowConfetti] = useState(false);
  // Rascunho de aposta escondida fora da vez (somente Operativos em espera)
  const [draftHiddenBet, setDraftHiddenBet] = useState<number[]>([]);
  // Contagem regressiva sincronizada
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const prevTurnKeyRef = useRef<string>(`${room.roundNumber}-${room.currentTurnIndex}`);
  const prevActionIdRef = useRef<string | null>(room.lastAction?.id ?? null);
  const prevRevealedKeysRef = useRef<Set<string>>(new Set(Object.keys(room.revealed)));
  const prevStatusRef = useRef(room.status);
  const lastBeepSecondRef = useRef<number | null>(null);
  const timeoutTriggeredForRef = useRef<string | null>(null);

  const isHost = room.hostId === me.id;
  const isFinished = room.status === 'finished';
  const isDuet = room.settings.mode === 'duet';
  const duetActiveClueSide = room.duetActiveClueSide ?? 'A';
  const duetPartner = isDuet ? room.players.find((p) => p.id !== me.id) ?? null : null;
  const duetFoundCount = 15 - (room.duetWordsRemaining ?? 15);
  const duetTurnsLeft = room.duetTurnsRemaining ?? room.settings.duetMaxTurns ?? 9;

  const isSpymaster = isDuet ? me.duetSide === duetActiveClueSide : me.role === 'spymaster';
  const activeTeam = getActiveTeam(room);
  const activeVisual = ROLE_VISUALS[isDuet ? 'green' : activeTeam];
  const gridDim = getGridDimension(room.settings.mode);

  const isMySpymasterTurn = isDuet
    ? !isFinished && room.phase === 'spymaster' && me.duetSide === duetActiveClueSide
    : !isFinished &&
      room.phase === 'spymaster' &&
      me.role === 'spymaster' &&
      me.team === activeTeam;

  const isMyOperativeTurn = isDuet
    ? !isFinished &&
      room.phase === 'operative' &&
      Boolean(me.duetSide) &&
      me.duetSide !== duetActiveClueSide
    : !isFinished &&
      room.phase === 'operative' &&
      me.role === 'operative' &&
      me.team === activeTeam;

  const isWaitingOperative =
    !isDuet &&
    !isFinished &&
    room.phase === 'operative' &&
    room.currentClue !== null &&
    me.role === 'operative' &&
    me.team !== null &&
    me.team !== activeTeam;

  const myConfirmedBet = useMemo(() => {
    if (!room.currentClue) return null;
    return (
      (room.hiddenBets ?? []).find(
        (b) => b.clueId === room.currentClue!.id && b.playerId === me.id,
      ) ?? null
    );
  }, [room.hiddenBets, room.currentClue, me.id]);

  const turnAlreadyRevealed = (room.turnCardsRevealedCount ?? 0) > 0;
  const canPlaceHiddenBet = isWaitingOperative && !myConfirmedBet && !turnAlreadyRevealed;
  const maxHiddenBets = room.currentClue ? getMaxHiddenBetsForClue(room.currentClue.count) : 1;

  // Limpa rascunho de aposta escondida quando muda a dica ou quando a equipe ativa revela carta
  useEffect(() => {
    setDraftHiddenBet([]);
  }, [room.currentClue?.id, room.phase, room.roundNumber, turnAlreadyRevealed]);

  // No Modo Dupla, volta automaticamente a ocultar o próprio mapa a cada nova dica / troca de fase
  useEffect(() => {
    setDuetRevealMyMap(false);
  }, [room.currentClue?.id, room.phase, room.roundNumber]);

  const getTeamName = (teamId: TeamId) => {
    const label =
      teamId === 'red' ? t.teamRed : teamId === 'blue' ? t.teamBlue : t.teamGreen;
    return t.teamPrefix(label);
  };

  const getTeamShort = (teamId: TeamId) =>
    teamId === 'red' ? t.teamRedShort : teamId === 'blue' ? t.teamBlueShort : t.teamGreenShort;

  // Detecta mudança de turno -> banner animado
  useEffect(() => {
    if (isFinished || isDuet) return;
    const key = `${room.roundNumber}-${room.currentTurnIndex}`;
    if (prevTurnKeyRef.current && prevTurnKeyRef.current !== key) {
      setTurnBannerTeam(activeTeam);
      const timer = setTimeout(() => setTurnBannerTeam(null), 2200);
      prevTurnKeyRef.current = key;
      return () => clearTimeout(timer);
    }
    prevTurnKeyRef.current = key;
  }, [room.roundNumber, room.currentTurnIndex, activeTeam, isFinished, isDuet]);

  // Detecta nova ação ao vivo -> flash central por ~2s + som (dica / tempo esgotado)
  useEffect(() => {
    const action = room.lastAction;
    if (action && action.id !== prevActionIdRef.current) {
      prevActionIdRef.current = action.id;
      setActionFlash(action);
      if (action.type === 'clue_sent') {
        soundEffects.clue();
      } else if (action.type === 'turn_timeout') {
        soundEffects.timeout();
      }
      const timer = setTimeout(() => setActionFlash(null), 2200);
      return () => clearTimeout(timer);
    }
    if (!action) {
      prevActionIdRef.current = null;
    }
  }, [room.lastAction]);

  // Timer sincronizado por `room.turnEndsAt` + bipe nos últimos 10s + timeout idempotente
  useEffect(() => {
    const endsAt = room.turnEndsAt;
    if (isFinished || !endsAt) {
      setSecondsLeft(null);
      lastBeepSecondRef.current = null;
      return;
    }

    const endsMs = Date.parse(endsAt);
    if (Number.isNaN(endsMs)) {
      setSecondsLeft(null);
      return;
    }

    const tick = () => {
      const remainingMs = endsMs - Date.now();
      const secs = Math.max(0, Math.ceil(remainingMs / 1000));
      setSecondsLeft(secs);

      if (secs > 0 && secs <= 10 && lastBeepSecondRef.current !== secs) {
        lastBeepSecondRef.current = secs;
        soundEffects.tick();
      }

      if (remainingMs <= -250 && timeoutTriggeredForRef.current !== endsAt) {
        timeoutTriggeredForRef.current = endsAt;
        void onTimeoutTurn(endsAt);
      }
    };

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [room.turnEndsAt, isFinished, onTimeoutTurn]);

  const formatTimer = (secs: number): string => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const formatOutcomeSummary = (): string => {
    const outcome = room.outcome;
    if (!outcome) return '';

    if (isDuet) {
      if (outcome.reason === 'all_words_found') return t.outcomeDuetVictory;
      if (outcome.reason === 'duet_out_of_turns') return t.outcomeDuetOutOfTurns;
      if (outcome.reason === 'assassin_elimination') return t.outcomeDuetAssassin;
      return outcome.summary;
    }

    const winnerTeam = outcome.winners[0] ? getTeamName(outcome.winners[0]) : '';
    const triggeredTeam = outcome.triggeredByTeam ? getTeamName(outcome.triggeredByTeam) : '';

    if (outcome.reason === 'all_words_found' && winnerTeam) {
      return t.outcomeTeamVictory(winnerTeam);
    }
    if (outcome.reason === 'assassin_elimination' && triggeredTeam && winnerTeam) {
      return t.outcomeAssassinWin(triggeredTeam, winnerTeam);
    }
    if (outcome.reason === 'assassin_sudden_death' && triggeredTeam) {
      if (outcome.winners.length === 1 && winnerTeam) {
        return t.outcomeAssassinSuddenDeathWin(triggeredTeam, winnerTeam);
      }
      return t.outcomeAssassinSuddenDeathTie(triggeredTeam);
    }
    return outcome.summary;
  };

  const formatActionText = (action: GameActionEvent): string => {
    if (action.type === 'clue_sent') {
      const countLabel = action.clueCount === null || action.clueCount === undefined ? '∞' : String(action.clueCount);
      return t.actionClueSent(action.actorName, action.word ?? '', countLabel);
    }
    if (action.type === 'card_revealed') {
      const translatedWord = action.word ? resolveCardWord(action.word, uiLanguage) : '';
      if (action.cardRole === 'assassin') {
        return t.actionCardAssassin(action.actorName, translatedWord);
      }
      if (isDuet) {
        if (action.cardRole === 'green') {
          return t.actionDuetCardFound(action.actorName, translatedWord);
        }
        return t.actionCardOther(action.actorName, translatedWord, t.neutral);
      }
      if (action.cardRole === action.actorTeam) {
        return t.actionCardOwn(action.actorName, translatedWord, getTeamName(action.actorTeam));
      }
      const roleLabel =
        action.cardRole === 'red'
          ? getTeamName('red')
          : action.cardRole === 'blue'
            ? getTeamName('blue')
            : action.cardRole === 'green'
              ? getTeamName('green')
              : t.neutral;
      return t.actionCardOther(action.actorName, translatedWord, roleLabel);
    }
    if (action.type === 'turn_ended') {
      if (isDuet) return t.actionDuetTurnEnded(action.actorName);
      const next = action.nextTeam ? getTeamName(action.nextTeam) : '';
      return t.actionTurnEnded(action.actorName, next);
    }
    if (isDuet) return t.actionDuetTurnTimeout;
    const next = action.nextTeam ? getTeamName(action.nextTeam) : '';
    return t.actionTurnTimeout(next);
  };

  // Detecta cartas recém-reveladas -> flip/shake + som
  useEffect(() => {
    const currentKeys = Object.keys(room.revealed);
    const newlyRevealed = currentKeys.filter((k) => !prevRevealedKeysRef.current.has(k));
    prevRevealedKeysRef.current = new Set(currentKeys);

    if (newlyRevealed.length === 0) return;

    const animPatch: Record<number, 'flip' | 'shake'> = {};
    let hasAssassin = false;
    let hasCorrect = false;
    let hasBad = false;

    for (const k of newlyRevealed) {
      const card = room.revealed[k];
      if (!card) continue;
      const isBad = card.role === 'neutral' || (card.role !== card.revealedByTeam && card.role !== 'assassin');
      animPatch[card.index] = isBad ? 'shake' : 'flip';

      if (card.role === 'assassin') {
        hasAssassin = true;
      } else if (card.role === card.revealedByTeam) {
        hasCorrect = true;
      } else {
        hasBad = true;
      }
    }

    // Toca no máximo 1 som (evita múltiplos sons simultâneos após reconexão)
    if (hasAssassin) {
      soundEffects.assassin();
    } else if (hasCorrect && !hasBad) {
      soundEffects.correct();
    } else if (hasBad) {
      soundEffects.neutralOrWrong();
    } else if (hasCorrect) {
      soundEffects.correct();
    }

    setCardAnims((prev) => ({ ...prev, ...animPatch }));
    const timer = setTimeout(() => {
      setCardAnims((prev) => {
        const next = { ...prev };
        for (const k of newlyRevealed) {
          delete next[Number(k)];
        }
        return next;
      });
    }, 550);
    return () => clearTimeout(timer);
  }, [room.revealed]);

  // Detecta vitória -> confete + som
  useEffect(() => {
    if (prevStatusRef.current !== 'finished' && room.status === 'finished') {
      if (room.outcome?.reason === 'all_words_found') {
        soundEffects.victory();
        setShowConfetti(true);
        const timer = setTimeout(() => setShowConfetti(false), 3400);
        prevStatusRef.current = room.status;
        return () => clearTimeout(timer);
      }
    }
    prevStatusRef.current = room.status;
  }, [room.status, room.outcome]);

  // Agrupa marcações ao vivo por índice de carta
  const marksByCard = useMemo(() => {
    const map: Record<number, PlayerPresence[]> = {};
    for (const p of Object.values(presenceMap)) {
      if (p.markedCardIndex !== null && p.markedCardIndex !== undefined) {
        if (!map[p.markedCardIndex]) map[p.markedCardIndex] = [];
        map[p.markedCardIndex].push(p);
      }
    }
    return map;
  }, [presenceMap]);

  // Agrupa marcadores de aposta escondida VISÍVEIS APENAS para operativos da mesma equipe em espera
  const hiddenBetMarkersByCard = useMemo(() => {
    const map: Record<number, HiddenBetMarker[]> = {};
    if (!isWaitingOperative || !room.currentClue || !me.team) return map;

    const currentClueId = room.currentClue.id;
    const teamBets = (room.hiddenBets ?? []).filter(
      (b) => b.clueId === currentClueId && b.playerTeam === me.team,
    );

    for (const bet of teamBets) {
      for (const idx of bet.cardIndices) {
        if (!map[idx]) map[idx] = [];
        map[idx].push({
          playerId: bet.playerId,
          playerName: bet.playerName,
          locked: true,
        });
      }
    }

    if (!myConfirmedBet) {
      for (const idx of draftHiddenBet) {
        if (!map[idx]) map[idx] = [];
        if (!map[idx].some((m) => m.playerId === me.id)) {
          map[idx].push({
            playerId: me.id,
            playerName: me.name,
            locked: false,
          });
        }
      }
    }

    return map;
  }, [isWaitingOperative, room.currentClue, room.hiddenBets, me.team, me.id, me.name, myConfirmedBet, draftHiddenBet]);

  const showDuetSecretColors = !isDuet || isFinished || !isMyOperativeTurn || duetRevealMyMap;

  const effectiveKeyMap: CardRole[] | null = isDuet
    ? isFinished && room.duetFullMaps
      ? duetViewEndMap === 'A'
        ? room.duetFullMaps.sideA
        : room.duetFullMaps.sideB
      : showDuetSecretColors
        ? spymasterKey
        : null
    : isFinished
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
    if (busy) return;
    if (isMyOperativeTurn) {
      if (myMarkedCard === index) {
        onMarkCard(null);
        await onRevealCard(index);
      } else {
        soundEffects.mark();
        onMarkCard(index);
      }
      return;
    }

    if (canPlaceHiddenBet) {
      soundEffects.mark();
      setDraftHiddenBet((prev) => {
        if (prev.includes(index)) {
          return prev.filter((i) => i !== index);
        }
        if (prev.length >= maxHiddenBets) {
          return [...prev.slice(1), index];
        }
        return [...prev, index];
      });
    }
  };

  const handleConfirmHiddenBet = async () => {
    if (!canPlaceHiddenBet || draftHiddenBet.length === 0 || busy) return;
    const indices = [...draftHiddenBet];
    await onSubmitHiddenBet(indices);
    setDraftHiddenBet([]);
  };

  const handleConfirmMarked = async () => {
    if (myMarkedCard === null || busy) return;
    const idx = myMarkedCard;
    onMarkCard(null);
    await onRevealCard(idx);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(buildShareableRoomUrl(room.code));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const teamLimit = room.settings.teamPlayerLimit ?? null;

  return (
    <div className="min-h-dvh flex flex-col max-w-4xl mx-auto px-1.5 sm:px-4 py-2 pb-5 gap-2 relative">
      {/* Confete discreto na vitória */}
      {showConfetti && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              style={{
                left: `${(i * 4.2) % 100}%`,
                animationDelay: `${(i % 6) * 0.14}s`,
              }}
              className={`absolute top-0 w-2.5 h-2.5 rounded-xs animate-confetti ${
                CONFETTI_COLORS[i % CONFETTI_COLORS.length]
              }`}
            />
          ))}
        </div>
      )}

      {/* Banner animado rápido na troca de turno */}
      {turnBannerTeam && (
        <div className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-50 animate-turn-banner">
          <div
            className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 shadow-2xl font-black text-sm ${ROLE_VISUALS[turnBannerTeam].badgeBg} ${ROLE_VISUALS[turnBannerTeam].badgeText} ${ROLE_VISUALS[turnBannerTeam].badgeBorder}`}
          >
            <RoleIcon role={turnBannerTeam} className="w-4 h-4" />
            <span>{t.turnChangedTo(getTeamName(turnBannerTeam))}</span>
          </div>
        </div>
      )}

      {/* Flash central destacado para qualquer ação ao vivo (~2s, toque fecha na hora) */}
      {actionFlash && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          onClick={() => setActionFlash(null)}
        >
          <div
            className={`w-full max-w-xs rounded-3xl border-2 p-4 text-center shadow-2xl space-y-1.5 ${
              actionFlash.cardRole === 'assassin'
                ? 'bg-zinc-950 text-red-200 border-red-500'
                : `${ROLE_VISUALS[actionFlash.actorTeam].badgeBg} ${ROLE_VISUALS[actionFlash.actorTeam].badgeText} ${ROLE_VISUALS[actionFlash.actorTeam].badgeBorder}`
            }`}
          >
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest opacity-90">
              {actionFlash.type === 'turn_timeout' ? (
                <Clock className="w-4 h-4" />
              ) : actionFlash.cardRole === 'assassin' ? (
                <Skull className="w-4 h-4 text-red-400" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{t.liveActionLabel}</span>
            </div>

            {actionFlash.type === 'clue_sent' ? (
              <>
                <div className="text-3xl font-black tracking-wide uppercase">
                  {actionFlash.word}{' '}
                  <span className="inline-flex items-center justify-center rounded-xl bg-black/30 px-2.5 py-0.5 ml-1">
                    {actionFlash.clueCount === null || actionFlash.clueCount === undefined
                      ? '∞'
                      : actionFlash.clueCount}
                  </span>
                </div>
                <p className="text-xs font-semibold opacity-90">
                  {isDuet ? t.duetMode : getTeamName(actionFlash.actorTeam)} • {actionFlash.actorName}
                </p>
              </>
            ) : (
              <p className="text-base sm:text-lg font-black leading-snug">
                {formatActionText(actionFlash)}
              </p>
            )}
            <p className="text-[10px] opacity-75 pt-0.5">{t.tapToContinue}</p>
          </div>
        </div>
      )}

      {/* Cabeçalho mobile em 2 linhas equilibradas (nunca corta nenhum botão!) */}
      <header
        className={`flex flex-col gap-1.5 px-2 py-1.5 rounded-xl border transition-colors duration-300 ${
          isFinished ? 'bg-slate-900 border-slate-800' : `${activeVisual.bannerBg} ${activeVisual.bannerBorder}`
        }`}
      >
        {/* Linha 1: Código, Conexão, Equipe/Papel */}
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1 text-xs font-black tracking-widest text-amber-400 shrink-0"
              title={t.copyLink}
            >
              <span>{room.code}</span>
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
            </button>

            <ConnectionStatusBadge
              status={connectionStatus}
              isOnlineMode={isRealtimeOnline}
              reconnecting={reconnecting}
              t={t}
              onReconnectNow={onReconnectNow}
            />
          </div>

          {isDuet ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-950/80 border border-emerald-500/40 px-2 py-1 text-[11px] font-bold text-emerald-200 max-w-[160px] truncate">
              <Handshake className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{t.duetSideLabel(me.duetSide ?? 'A')}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setRolePickerOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-200 max-w-[160px] truncate"
            >
              {isSpymaster ? (
                <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              )}
              <span className="truncate">
                {me.team && me.role
                  ? `${getTeamShort(me.team)} • ${isSpymaster ? t.spymaster : t.operatives}`
                  : t.chooseTeamAndRole}
              </span>
            </button>
          )}
        </div>

        {/* Linha 2: Idioma + Controles compactos (todos cabem confortavelmente em 360px) */}
        <div className="flex flex-wrap items-center justify-between gap-1">
          <LanguageSelector language={uiLanguage} t={t} onChange={onChangeUILanguage} />

          <div className="flex items-center gap-1">
            <InviteButton roomCode={room.code} isOnlineMode={isRealtimeOnline} t={t} compact />

            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex items-center justify-center rounded-lg bg-slate-950/80 border border-slate-800 p-1.5 text-slate-300 hover:text-white"
              aria-label="Sound"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-500" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
            </button>

            <button
              type="button"
              onClick={() => setIsZoomed((z) => !z)}
              className={`inline-flex items-center gap-1 rounded-lg border p-1.5 text-xs font-bold transition ${
                isZoomed
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-950/80 text-slate-200 border-slate-800'
              }`}
              title={isZoomed ? t.compact : t.zoom}
            >
              {isZoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-950/80 border border-slate-800 px-1.5 py-1.5 text-xs font-bold text-slate-200"
              title={t.clueHistoryTitle}
            >
              <History className="w-3.5 h-3.5 text-amber-400" />
              {room.clueHistory.length > 0 && (
                <span className="text-[10px] font-black text-amber-300 leading-none">
                  {room.clueHistory.length}
                </span>
              )}
            </button>

            {isHost && (
              <button
                type="button"
                onClick={() => setNewRoundOpen(true)}
                className="inline-flex items-center justify-center rounded-lg bg-slate-950/80 border border-slate-800 p-1.5 text-amber-300"
                title={t.newRound}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setHowToPlayOpen(true)}
              className="inline-flex items-center justify-center rounded-lg bg-slate-950/80 border border-slate-800 p-1.5 text-slate-300 hover:text-amber-300"
              title={t.howToPlay}
              aria-label={t.howToPlay}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => void onLeaveRoom()}
              className="inline-flex items-center justify-center rounded-lg bg-slate-950/80 border border-slate-800 hover:border-rose-500/50 p-1.5 text-slate-300 hover:text-rose-300"
              title={t.leaveRoom}
              aria-label={t.leaveRoom}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Placar compacto das equipes + membros (ou Placar Cooperativo no Modo Dupla) */}
      {isDuet ? (
        <div className="grid grid-cols-2 gap-1.5 px-1">
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-emerald-100">
            <div className="flex items-center gap-1.5 min-w-0">
              <Handshake className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-extrabold truncate">{t.duetWordsLabel}</span>
            </div>
            <span className="text-base font-black tabular-nums text-emerald-300">
              {duetFoundCount}/15
            </span>
          </div>
          <div
            className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
              duetTurnsLeft <= 2
                ? 'border-rose-500/60 bg-rose-950/50 text-rose-100'
                : 'border-amber-500/40 bg-amber-950/30 text-amber-100'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-extrabold truncate">{t.duetTurnsRemainingLabel}</span>
            </div>
            <span className="text-base font-black tabular-nums">{duetTurnsLeft}</span>
          </div>
        </div>
      ) : (
        <div className={`grid gap-1.5 px-1 ${room.turnOrder.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {room.turnOrder.map((teamId) => {
            const v = ROLE_VISUALS[teamId];
            const remaining = room.remainingCounts[teamId] ?? 0;
            const isEliminated = room.eliminatedTeams.includes(teamId);
            const isActive = !isFinished && activeTeam === teamId;
            const isWinner = isFinished && room.outcome?.winners.includes(teamId);
            const members = room.players.filter((p) => p.team === teamId);

            return (
              <button
                key={teamId}
                type="button"
                onClick={() => setRolePickerOpen(true)}
                className={`text-left flex flex-col gap-1 rounded-xl border px-2.5 py-1.5 transition ${
                  isEliminated
                    ? 'bg-zinc-950/80 border-zinc-800 text-zinc-500 line-through opacity-70'
                    : isActive || isWinner
                      ? `${v.bannerBg} ${v.bannerBorder} ring-2 ${v.ringClass} text-white shadow-lg`
                      : 'bg-slate-900/80 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md ${v.badgeBg} ${v.badgeText} shrink-0`}>
                      {isEliminated ? <Skull className="w-3 h-3" /> : <RoleIcon role={teamId} className="w-3 h-3" />}
                    </span>
                    <span className="text-[11px] sm:text-xs font-extrabold truncate">
                      {teamId === 'red' ? t.teamRed : teamId === 'blue' ? t.teamBlue : t.teamGreen}
                    </span>
                  </div>
                  <span className="text-base sm:text-lg font-black tabular-nums leading-none">
                    {remaining}
                  </span>
                </div>

                {/* Lista compacta de membros com ícone de Espião / inicial */}
                {members.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {members.slice(0, 5).map((m) => (
                      <span
                        key={m.id}
                        className="inline-flex items-center gap-0.5 rounded bg-black/30 px-1 py-0.2 text-[9px] font-semibold text-slate-200 max-w-[74px] truncate"
                      >
                        {m.role === 'spymaster' ? (
                          <Eye className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                        )}
                        <span className="truncate">{m.name}</span>
                      </span>
                    ))}
                    {members.length > 5 && (
                      <span className="text-[9px] text-slate-400">+{members.length - 5}</span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Banner de Turno ou Fim de Jogo */}
      {isFinished && room.outcome ? (
        <>
          <div className="mx-1 rounded-2xl bg-gradient-to-r from-amber-500/20 via-amber-400/15 to-amber-500/20 border border-amber-400/60 p-3 text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 text-amber-300 font-black text-sm uppercase tracking-wider">
              <Trophy className="w-4 h-4" />
              <span>{t.gameOver}</span>
            </div>
            <p className="text-sm sm:text-base font-bold text-white">{formatOutcomeSummary()}</p>
            {isHost && (
              <button
                type="button"
                onClick={() => setNewRoundOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-4 py-2 text-xs sm:text-sm transition"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.newRound}</span>
              </button>
            )}
          </div>

          {isDuet ? (
            room.duetFullMaps && (
              <div className="mx-1 flex items-center justify-center gap-2 rounded-xl bg-slate-900 border border-slate-800 p-1.5">
                <button
                  type="button"
                  onClick={() => setDuetViewEndMap('A')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-black transition ${
                    duetViewEndMap === 'A'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.duetMapA}
                </button>
                <button
                  type="button"
                  onClick={() => setDuetViewEndMap('B')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-black transition ${
                    duetViewEndMap === 'B'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.duetMapB}
                </button>
              </div>
            )
          ) : (
            <MatchRanking
              room={room}
              currentPlayerId={me.id}
              isHost={isHost}
              busy={busy}
              t={t}
              onResetScoreboard={onResetScoreboard}
            />
          )}
        </>
      ) : (
        <div className={`mx-1 rounded-xl border px-3 py-2 transition-colors duration-300 ${activeVisual.bannerBg} ${activeVisual.bannerBorder}`}>
          {room.phase === 'spymaster' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white min-w-0">
                  {isDuet ? (
                    <Handshake className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <RoleIcon role={activeTeam} className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">
                    {isDuet
                      ? isMySpymasterTurn
                        ? t.duetYourTurnClue
                        : t.duetPartnerTurnClue(duetPartner?.name ?? '...')
                      : isMySpymasterTurn
                        ? t.yourTurnSpy
                        : t.turnOfSpy(getTeamName(activeTeam))}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {secondsLeft !== null && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-black tabular-nums ${
                        secondsLeft <= 10
                          ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
                          : 'bg-slate-950/80 text-amber-300 border-slate-700'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {formatTimer(secondsLeft)}
                    </span>
                  )}
                  {(isDuet || isSpymaster) && (
                    <span className="rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                      {t.mapActive}
                    </span>
                  )}
                </div>
              </div>

              {isMySpymasterTurn && (
                <form onSubmit={(e) => void handleClueSubmit(e)} className="space-y-2">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={clueWord}
                      onChange={(e) => {
                        setClueWord(e.target.value.replace(/\s+/g, ''));
                        setClueError(null);
                      }}
                      placeholder={t.cluePlaceholder}
                      maxLength={28}
                      className="flex-1 min-w-0 rounded-lg bg-slate-950/90 border border-slate-700 focus:border-amber-400 focus:outline-none px-3 py-2 text-sm font-bold uppercase text-white placeholder:normal-case placeholder:font-normal placeholder:text-slate-500"
                    />
                    <button
                      type="submit"
                      disabled={busy || !clueWord.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 px-3.5 py-2 text-xs sm:text-sm font-black text-slate-950 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{t.send}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    <span className="text-[10px] font-bold uppercase text-slate-300 mr-1 shrink-0">
                      {t.qty}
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
                    {isDuet
                      ? isMyOperativeTurn
                        ? t.duetYourTurnGuess
                        : t.duetPartnerTurnGuess(duetPartner?.name ?? '...')
                      : isMyOperativeTurn
                        ? t.tapToMarkConfirm
                        : `${t.operatives} (${getTeamName(activeTeam)})`}
                  </div>
                  <div className="text-slate-300/80">
                    {t.guesses}{' '}
                    {room.guessesRemaining === null
                      ? t.unlimited
                      : `${t.remaining(room.guessesRemaining)}${
                          room.currentClue?.count ? t.bonusSuffix(room.currentClue.count) : ''
                        }`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {secondsLeft !== null && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-black tabular-nums ${
                      secondsLeft <= 10
                        ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
                        : 'bg-slate-950/80 text-amber-300 border-slate-700'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {formatTimer(secondsLeft)}
                  </span>
                )}
                {isMyOperativeTurn && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      onMarkCard(null);
                      void onEndTurn();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-slate-600 px-2.5 py-1.5 text-xs font-bold text-white transition"
                  >
                    <Flag className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t.endTurn}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Barra de confirmação quando o jogador marcou uma carta */}
      {isMyOperativeTurn && myMarkedCard !== null && (
        <div className="mx-1 flex items-center justify-between gap-2 rounded-xl bg-amber-500/20 border border-amber-400 px-3 py-2">
          <span className="text-xs sm:text-sm font-bold text-amber-100 truncate">
            {t.revealPrompt(resolveCardWord(room.words[myMarkedCard], uiLanguage))}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onMarkCard(null)}
              className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-300"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmMarked()}
              className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950"
            >
              {t.confirmReveal}
            </button>
          </div>
        </div>
      )}

      {/* Barra de Aposta Escondida fora da vez (apenas Operativos em espera) */}
      {isWaitingOperative && (
        <div className="mx-1 rounded-xl bg-violet-950/60 border border-dashed border-violet-400/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          {myConfirmedBet ? (
            <div className="flex items-center gap-1.5 text-xs font-bold text-violet-200">
              <Lock className="w-3.5 h-3.5 text-violet-300 shrink-0" />
              <span>{t.hiddenBetLocked(myConfirmedBet.cardIndices.length)}</span>
            </div>
          ) : turnAlreadyRevealed ? (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-300/80">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{t.hiddenBetClosedTurnStarted}</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1.5 text-xs text-violet-100 min-w-0">
                <Target className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                <span className="font-semibold">
                  {draftHiddenBet.length > 0
                    ? t.hiddenBetSelected(draftHiddenBet.length, maxHiddenBets)
                    : t.hiddenBetBanner(maxHiddenBets)}
                </span>
              </div>
              {draftHiddenBet.length > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDraftHiddenBet([])}
                    className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-300"
                  >
                    {t.hiddenBetClear}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleConfirmHiddenBet()}
                    className="inline-flex items-center gap-1 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-50 px-3 py-1 text-xs font-black text-white"
                  >
                    <Lock className="w-3 h-3" />
                    <span>{t.confirmHiddenBet}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Faixa compacta fixa de última ação ao vivo (logo acima do tabuleiro, sem espaço morto) */}
      {room.lastAction && (
        <div
          className={`mx-1 flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
            room.lastAction.cardRole === 'assassin'
              ? 'bg-zinc-950 border-red-500/60 text-red-200'
              : `${ROLE_VISUALS[room.lastAction.actorTeam].bannerBg} ${ROLE_VISUALS[room.lastAction.actorTeam].bannerBorder} text-slate-100`
          }`}
        >
          <span
            className={`inline-flex items-center justify-center w-5 h-5 rounded-md shrink-0 ${ROLE_VISUALS[room.lastAction.actorTeam].badgeBg} ${ROLE_VISUALS[room.lastAction.actorTeam].badgeText}`}
          >
            {room.lastAction.type === 'turn_timeout' ? (
              <Clock className="w-3 h-3" />
            ) : (
              <RoleIcon role={room.lastAction.actorTeam} className="w-3 h-3" />
            )}
          </span>
          <span className="truncate">{formatActionText(room.lastAction)}</span>
        </div>
      )}

      {/* Modo Dupla na vez de adivinhar: botão Ver/Ocultar meu mapa + aviso de 1 linha */}
      {isDuet && isMyOperativeTurn && (
        <div className="mx-1 flex items-center justify-between gap-2 rounded-xl bg-slate-900/90 border border-slate-700/80 px-2.5 py-1.5">
          <p className="text-[11px] text-slate-300 leading-snug min-w-0">
            {duetRevealMyMap
              ? t.duetMapViewHint(me.duetSide ?? 'A')
              : t.duetMapHiddenNotice}
          </p>
          <button
            type="button"
            onClick={() => setDuetRevealMyMap((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold shrink-0 transition ${
              duetRevealMyMap
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-emerald-400/60 hover:text-emerald-200'
            }`}
          >
            {duetRevealMyMap ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{duetRevealMyMap ? t.duetHideMyMap : t.duetShowMyMap}</span>
          </button>
        </div>
      )}

      {/* TABULEIRO com borda colorida do turno (sem espaço vertical vazio acima das cartas) */}
      <main
        className={`flex flex-col justify-start rounded-2xl border-2 p-1 sm:p-2 transition-colors duration-300 ${
          isFinished ? 'border-slate-800/80' : activeVisual.bannerBorder
        }`}
      >
        <div
          className={`grid w-full ${
            isZoomed
              ? 'grid-cols-3 sm:grid-cols-4 gap-2 px-1'
              : gridDim === 6
                ? 'grid-cols-6 gap-1 sm:gap-2'
                : 'grid-cols-5 gap-1.5 sm:gap-2'
          }`}
        >
          {room.words.map((word, idx) => {
            const neutralSides = isDuet ? room.duetNeutralMarks?.[String(idx)] ?? [] : [];
            const alreadyNeutralForCurrentClue = isDuet && neutralSides.includes(duetActiveClueSide);
            return (
              <BoardCard
                key={`${room.roundNumber}-${idx}`}
                word={resolveCardWord(word, uiLanguage)}
                index={idx}
                gridDim={gridDim}
                isZoomed={isZoomed}
                isSpymaster={isDuet ? showDuetSecretColors : isSpymaster}
                isFinished={isFinished}
                secretRole={effectiveKeyMap ? effectiveKeyMap[idx] ?? null : null}
                revealed={room.revealed[String(idx)]}
                duetNeutralSides={neutralSides}
                markedBy={marksByCard[idx] ?? []}
                hiddenBetMarkers={hiddenBetMarkersByCard[idx] ?? []}
                isDraftHiddenBet={draftHiddenBet.includes(idx)}
                justRevealedAnim={cardAnims[idx] ?? null}
                canGuess={isMyOperativeTurn && !busy && !alreadyNeutralForCurrentClue}
                canHiddenBet={canPlaceHiddenBet && !busy}
                isMyMark={myMarkedCard === idx}
                t={t}
                onSelect={(cardIdx) => void handleCardTap(cardIdx)}
              />
            );
          })}
        </div>
      </main>

      <footer className="flex items-center justify-between px-1 text-[10px] sm:text-xs text-slate-400">
        <span>
          {isDuet
            ? t.duetMapViewHint(me.duetSide ?? 'A')
            : isSpymaster
              ? t.spymasterView
              : t.operativeView}
        </span>
        {gridDim === 6 && !isZoomed && (
          <button
            type="button"
            onClick={() => setIsZoomed(true)}
            className="text-amber-300 font-semibold underline"
          >
            {t.smallWordsHint}
          </button>
        )}
      </footer>

      <HowToPlayModal
        open={howToPlayOpen}
        t={t}
        onClose={() => setHowToPlayOpen(false)}
      />

      <ClueHistoryModal
        open={historyOpen}
        clues={room.clueHistory}
        is3Teams={room.settings.mode === '3teams'}
        t={t}
        onClose={() => setHistoryOpen(false)}
      />

      {newRoundOpen && (
        <NewRoundModal
          open={newRoundOpen}
          currentSettings={room.settings}
          busy={busy}
          t={t}
          onClose={() => setNewRoundOpen(false)}
          onStartDirect={async (settings, roundMode) => {
            await onStartNewRound(settings, roundMode);
            setNewRoundOpen(false);
          }}
          onReturnToLobby={async () => {
            await onReturnToLobby();
            setNewRoundOpen(false);
          }}
        />
      )}

      {/* Modal de Jogadores e Equipes */}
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
                <span>{t.playersInRoom(room.players.length)}</span>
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
                const spymasters = teamPlayers.filter((p) => p.role === 'spymaster');
                const isTeamFull =
                  teamLimit !== null &&
                  me.team !== teamId &&
                  teamPlayers.length >= teamLimit;
                const canClaimSpy =
                  !isTeamFull &&
                  spymasters.length === 0 &&
                  me.role !== 'operative';

                return (
                  <div key={teamId} className={`rounded-xl border p-3 space-y-2 ${v.bannerBg} ${v.bannerBorder}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-sm text-white">
                        <RoleIcon role={teamId} className="w-4 h-4" />
                        <span>{getTeamName(teamId)}</span>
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
                            + {t.spymaster}
                          </button>
                        )}
                        {!isTeamFull && !(me.team === teamId && me.role === 'operative') && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              await onSelectRole(teamId, 'operative');
                              setRolePickerOpen(false);
                            }}
                            className="rounded-md bg-slate-900 px-2 py-1 text-[11px] font-bold text-slate-100"
                          >
                            + {t.operatives}
                          </button>
                        )}
                      </div>
                    </div>
                    <ul className="space-y-1 text-xs text-slate-200">
                      {teamPlayers.length === 0 ? (
                        <li className="text-slate-400 italic">—</li>
                      ) : (
                        teamPlayers.map((p) => {
                          const online = !presenceMap[p.id] || presenceMap[p.id].status === 'online';
                          return (
                            <li key={p.id} className="flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    online ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                                  }`}
                                />
                                {p.role === 'spymaster' ? (
                                  <Eye className="w-3 h-3 text-amber-300" />
                                ) : (
                                  <UserCheck className="w-3 h-3 text-sky-300" />
                                )}
                                <span>
                                  {p.name} {p.id === me.id && <strong className="text-amber-300">{t.youTag}</strong>}
                                </span>
                                {p.isHost && <Crown className="w-3 h-3 text-amber-400" />}
                              </span>
                              <span className="text-[10px] uppercase font-bold opacity-80">
                                {p.role === 'spymaster' ? t.spymaster : t.operatives}
                              </span>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
