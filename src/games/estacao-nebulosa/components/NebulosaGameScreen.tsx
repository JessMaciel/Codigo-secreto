import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Hand,
  HelpCircle,
  LayoutGrid,
  LogOut,
  RefreshCw,
  Rocket,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
  Telescope,
} from 'lucide-react';
import { ConnectionStatusBadge } from '../../../components/ConnectionStatusBadge';
import { InviteButton } from '../../../components/InviteButton';
import { LanguageSelector } from '../../../components/LanguageSelector';
import type { Translations, UILanguage } from '../../../i18n/translations';
import type { RealtimeChannelState } from '../../../services/roomService';
import { buildShareableRoomUrl } from '../../../utils/playerIdentity';
import { isSoundMuted, setSoundMuted, soundEffects } from '../../../utils/soundEffects';
import { getCardDef } from '../data/cards';
import {
  ACTION_ORDER,
  calculatePlayerScore,
  getEffectiveBuildCost,
  getRankedNebulosaPlayers,
} from '../game/engine';
import type { NebulosaTranslations } from '../i18n/translations';
import type {
  NebulosaActionEvent,
  NebulosaActionId,
  NebulosaPlayer,
  NebulosaRoomState,
} from '../types';
import { NebulosaCardView } from './NebulosaCardView';
import { NebulosaHowToPlayModal } from './NebulosaHowToPlayModal';

interface NebulosaGameScreenProps {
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
  onChooseAction: (action: NebulosaActionId) => Promise<void>;
  onConfirmExplore: (keepInstanceIds: string[]) => Promise<void>;
  onConfirmBuild: (buildInstanceId: string, discardInstanceIds: string[]) => Promise<void>;
  onExecuteSell: (commerceInstanceId: string) => Promise<void>;
  onSkipPhase: () => Promise<void>;
  onTimeoutPhase: (expectedEndsAt: string) => Promise<void>;
  onStartNewMatch: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

type MobileTab = 'action' | 'station' | 'hand';

const ACTION_BUTTON_META: Record<
  NebulosaActionId,
  { bg: string; border: string; text: string; Icon: typeof Telescope }
> = {
  explore: {
    bg: 'bg-sky-950/80 hover:bg-sky-900/80',
    border: 'border-sky-400/70',
    text: 'text-sky-200',
    Icon: Telescope,
  },
  build: {
    bg: 'bg-amber-950/80 hover:bg-amber-900/80',
    border: 'border-amber-400/70',
    text: 'text-amber-200',
    Icon: Wrench,
  },
  produce: {
    bg: 'bg-emerald-950/80 hover:bg-emerald-900/80',
    border: 'border-emerald-400/70',
    text: 'text-emerald-200',
    Icon: Zap,
  },
  sell: {
    bg: 'bg-purple-950/80 hover:bg-purple-900/80',
    border: 'border-purple-400/70',
    text: 'text-purple-200',
    Icon: Rocket,
  },
};

export function NebulosaGameScreen({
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
  onChooseAction,
  onConfirmExplore,
  onConfirmBuild,
  onExecuteSell,
  onSkipPhase,
  onTimeoutPhase,
  onStartNewMatch,
  onLeaveRoom,
}: NebulosaGameScreenProps) {
  const [activeTab, setActiveTab] = useState<MobileTab>('action');
  const [exploreKeepIds, setExploreKeepIds] = useState<string[]>([]);
  const [buildTargetId, setBuildTargetId] = useState<string | null>(null);
  const [buildDiscardIds, setBuildDiscardIds] = useState<string[]>([]);
  const [peekingId, setPeekingId] = useState<string | null>(null);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const lastBeepRef = useRef<number | null>(null);
  const timeoutTriggeredRef = useRef<string | null>(null);
  const prevPhaseKeyRef = useRef(`${room.round}-${room.phase}`);
  const prevActionIdRef = useRef<string | null>(room.lastAction?.id ?? null);
  const prevStatusRef = useRef(room.status);

  const isHost = room.hostId === me.id;
  const isFinished = room.status === 'finished';

  // Auto-foca na aba Ação sempre que muda a fase/rodada
  useEffect(() => {
    const key = `${room.round}-${room.phase}`;
    if (prevPhaseKeyRef.current !== key) {
      prevPhaseKeyRef.current = key;
      setExploreKeepIds([]);
      setBuildTargetId(null);
      setBuildDiscardIds([]);
      if (!isFinished) setActiveTab('action');
    }
  }, [room.round, room.phase, isFinished]);

  // Sons reativos às ações ao vivo
  useEffect(() => {
    const action = room.lastAction;
    if (action && action.id !== prevActionIdRef.current) {
      prevActionIdRef.current = action.id;
      if (action.type === 'phases_revealed') soundEffects.clue();
      else if (action.type === 'build_done') soundEffects.buildTile();
      else if (action.type === 'produce_done') soundEffects.combo();
      else if (action.type === 'sell_done') soundEffects.correct();
      else if (action.type === 'explore_done') soundEffects.takeTile();
    }
  }, [room.lastAction]);

  useEffect(() => {
    if (prevStatusRef.current !== 'finished' && room.status === 'finished') {
      soundEffects.victory();
    }
    prevStatusRef.current = room.status;
  }, [room.status]);

  // Timer sincronizado
  useEffect(() => {
    const endsAt = room.turnEndsAt;
    if (isFinished || !endsAt) {
      setSecondsLeft(null);
      lastBeepRef.current = null;
      return;
    }
    const endsMs = Date.parse(endsAt);
    if (Number.isNaN(endsMs)) {
      setSecondsLeft(null);
      return;
    }
    const tick = () => {
      const remMs = endsMs - Date.now();
      const secs = Math.max(0, Math.ceil(remMs / 1000));
      setSecondsLeft(secs);
      if (secs > 0 && secs <= 10 && lastBeepRef.current !== secs) {
        lastBeepRef.current = secs;
        soundEffects.tick();
      }
      if (remMs <= -250 && timeoutTriggeredRef.current !== endsAt) {
        timeoutTriggeredRef.current = endsAt;
        void onTimeoutPhase(endsAt);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [room.turnEndsAt, isFinished, onTimeoutPhase]);

  const formatTimer = (secs: number) =>
    `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

  const formatLastAction = (ev: NebulosaActionEvent): string => {
    if (ev.type === 'phases_revealed') {
      const names = (ev.actions ?? []).map((a) => nt.actions[a].name).join(' → ');
      return nt.actionPhasesRevealed(names);
    }
    if (ev.type === 'explore_done') {
      return nt.actionExploreDone(ev.actorName ?? '', ev.cardsDrawn ?? 1);
    }
    if (ev.type === 'build_done') {
      const title = ev.cardId ? getCardDef(ev.cardId).title[uiLanguage] : '';
      return nt.actionBuildDone(ev.actorName ?? '', title);
    }
    if (ev.type === 'produce_done') return nt.actionProduceDone;
    return nt.actionSellDone(ev.actorName ?? '', ev.starsGained ?? 0, ev.cardsDrawn ?? 0);
  };

  const handleCopy = async () => {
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

  const toggleExploreCard = (instanceId: string) => {
    setExploreKeepIds((prev) => {
      if (prev.includes(instanceId)) return prev.filter((id) => id !== instanceId);
      if (prev.length >= me.pendingExploreKeep) {
        return [...prev.slice(1), instanceId];
      }
      return [...prev, instanceId];
    });
  };

  const targetHandCard = buildTargetId
    ? me.hand.find((c) => c.instanceId === buildTargetId) ?? null
    : null;
  const targetEffectiveCost = targetHandCard
    ? getEffectiveBuildCost(me, targetHandCard.cardId)
    : 0;
  const canAffordTarget = targetHandCard
    ? me.hand.length - 1 >= targetEffectiveCost
    : false;

  const toggleDiscardCard = (instanceId: string) => {
    if (instanceId === buildTargetId) return;
    setBuildDiscardIds((prev) => {
      if (prev.includes(instanceId)) return prev.filter((id) => id !== instanceId);
      if (prev.length >= targetEffectiveCost) {
        return [...prev.slice(1), instanceId];
      }
      return [...prev, instanceId];
    });
  };

  const cargoCount = me.station.filter((s) => s.hasCargo).length;
  const viewedPlayer = peekingId
    ? room.players.find((p) => p.id === peekingId) ?? me
    : me;
  const rankedPlayers = useMemo(() => getRankedNebulosaPlayers(room), [room]);

  return (
    <div className="min-h-dvh flex flex-col max-w-2xl mx-auto px-2 sm:px-4 py-2 pb-6 gap-2">
      {/* Cabeçalho compacto em 2 linhas (nunca vaza em 360–430px) */}
      <header className="flex flex-col gap-1.5 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-black tracking-widest text-sky-300"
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

          <div className="inline-flex items-center gap-1.5 rounded-lg bg-sky-950/70 border border-sky-500/40 px-2 py-1 text-[11px] font-black text-sky-200">
            <span>{nt.roundLabel(room.round)}</span>
            <span className="opacity-50">•</span>
            <span className="text-amber-300">{nt.starPoolLabel(room.starPool)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1">
          <LanguageSelector language={uiLanguage} t={t} onChange={onChangeUILanguage} />
          <div className="flex items-center gap-1">
            <InviteButton roomCode={room.code} isOnlineMode={isRealtimeOnline} t={t} compact />
            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
              aria-label="Sound"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-500" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
            </button>
            <button
              type="button"
              onClick={() => setHowToPlayOpen(true)}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sky-300"
              title={nt.howToPlay}
              aria-label={nt.howToPlay}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void onLeaveRoom()}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-rose-300"
              title={t.leaveRoom}
              aria-label={t.leaveRoom}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Barra de jogadores + status "pronto" (sem revelar escolha secreta!) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {room.players.map((p) => {
          const scoreNow = calculatePlayerScore(p).total;
          const isReady = room.phase === 'choose_action' ? p.chosenAction !== null : p.phaseReady;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPeekingId(p.id === me.id ? null : p.id);
                setActiveTab('station');
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left shrink-0 transition ${
                peekingId === p.id
                  ? 'bg-slate-800 border-sky-400 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  isFinished
                    ? ''
                    : isReady
                      ? 'bg-emerald-400'
                      : 'bg-amber-400 animate-pulse'
                }`}
                style={isFinished ? { backgroundColor: p.color } : undefined}
                title={isReady ? nt.readyBadge : nt.thinkingBadge}
              />
              <div className="leading-tight">
                <div className="text-[11px] font-bold flex items-center gap-1">
                  <span className="max-w-[70px] truncate">{p.name}</span>
                  {p.id !== me.id && <Eye className="w-2.5 h-2.5 opacity-60" />}
                </div>
                <div className="text-[10px] text-amber-300 font-black tabular-nums">
                  {scoreNow}⭐ • {p.station.length}/8
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Última ação ao vivo + Timer */}
      {(room.lastAction || secondsLeft !== null) && !isFinished && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 text-xs">
          <div className="flex items-center gap-1.5 text-slate-200 font-semibold min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="truncate">
              {room.lastAction ? formatLastAction(room.lastAction) : nt.chooseActionTitle}
            </span>
          </div>
          {secondsLeft !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-black tabular-nums shrink-0 ${
                secondsLeft <= 10
                  ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
                  : 'bg-slate-950 text-amber-300 border-slate-700'
              }`}
            >
              <Clock className="w-3 h-3" />
              {formatTimer(secondsLeft)}
            </span>
          )}
        </div>
      )}

      {/* FIM DE PARTIDA + RANKING */}
      {isFinished ? (
        <section className="rounded-2xl bg-gradient-to-b from-sky-500/15 to-slate-900 border border-sky-400/60 p-4 space-y-3">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 text-amber-300 font-black text-sm uppercase tracking-wider">
              <Trophy className="w-4 h-4" />
              <span>{nt.matchFinished}</span>
            </div>
            {rankedPlayers[0] && (
              <p className="text-base font-black text-white">
                {nt.winnerBanner(
                  rankedPlayers[0].name,
                  rankedPlayers[0].scoreBreakdown?.total ?? calculatePlayerScore(rankedPlayers[0]).total,
                )}
              </p>
            )}
          </div>

          <ul className="space-y-1.5">
            {rankedPlayers.map((p, idx) => {
              const sb = p.scoreBreakdown ?? calculatePlayerScore(p);
              return (
                <li
                  key={p.id}
                  className={`rounded-xl border p-2.5 space-y-1.5 ${
                    p.id === me.id
                      ? 'bg-sky-950/40 border-sky-400/60'
                      : 'bg-slate-950/70 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-black shrink-0 ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950'
                            : idx === 1
                              ? 'bg-slate-300 text-slate-950'
                              : idx === 2
                                ? 'bg-amber-700 text-white'
                                : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-sm font-bold text-white truncate">
                        {p.name} {p.id === me.id && <span className="text-sky-400 text-xs">{t.youTag}</span>}
                      </span>
                    </div>
                    <span className="text-sm font-black text-amber-300 tabular-nums">{sb.total} ⭐</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-300">
                    <span className="rounded bg-slate-900 px-1.5 py-0.5">{nt.scoreCardVp}: +{sb.cardVp}</span>
                    <span className="rounded bg-slate-900 px-1.5 py-0.5">{nt.scoreStars}: +{sb.starTokens}</span>
                    <span className="rounded bg-slate-900 px-1.5 py-0.5">{nt.scoreEndBonuses}: +{sb.endBonuses}</span>
                  </div>
                </li>
              );
            })}
          </ul>

          {isHost && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onStartNewMatch()}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black py-2.5 text-sm transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{nt.newMatchSameGroup}</span>
            </button>
          )}
        </section>
      ) : (
        <>
          {/* 3 Abas Mobile: Ação da Rodada | Minha Estação | Minha Mão */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('action')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                activeTab === 'action' ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>{nt.tabAction}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPeekingId(null);
                setActiveTab('station');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                activeTab === 'station' ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>
                {nt.tabStation} ({me.station.length}/8)
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hand')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                activeTab === 'hand' ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>
                {nt.tabHand} ({me.hand.length})
              </span>
            </button>
          </div>

          {/* ABA 1: AÇÃO DA RODADA */}
          {activeTab === 'action' && (
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-3">
              {/* FASE: ESCOLHA SECRETA */}
              {room.phase === 'choose_action' && (
                <>
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-black text-white">{nt.chooseActionTitle}</h2>
                    <p className="text-xs text-slate-400">{nt.chooseActionSub}</p>
                  </div>

                  {me.chosenAction ? (
                    <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/50 p-4 text-center space-y-1.5">
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                      <div className="text-sm font-black text-emerald-200">
                        {nt.actions[me.chosenAction].name}
                      </div>
                      <p className="text-xs text-slate-300">{nt.waitingOthers}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ACTION_ORDER.map((act) => {
                        const meta = ACTION_BUTTON_META[act];
                        const info = nt.actions[act];
                        const Icon = meta.Icon;
                        return (
                          <button
                            key={act}
                            type="button"
                            disabled={busy}
                            onClick={() => void onChooseAction(act)}
                            className={`rounded-xl border-2 p-3 text-left transition active:scale-[0.98] space-y-1 ${meta.bg} ${meta.border}`}
                          >
                            <div className={`flex items-center gap-2 font-black text-sm ${meta.text}`}>
                              <Icon className="w-4 h-4 shrink-0" />
                              <span>{info.name}</span>
                            </div>
                            <p className="text-[11px] text-slate-200">{info.normal}</p>
                            <p className="text-[11px] font-bold text-amber-300">{info.bonus}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* FASE: EXPLORAR */}
              {room.phase === 'explore' && (
                <>
                  {me.phaseReady ? (
                    <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 p-4 text-center text-xs text-emerald-200 font-bold">
                      {nt.waitingOthers}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <h2 className="text-sm font-black text-sky-300">
                        {nt.exploreTitle(me.pendingExploreKeep, me.pendingExploreCards.length)}
                      </h2>
                      <div className="space-y-2">
                        {me.pendingExploreCards.map((c) => (
                          <NebulosaCardView
                            key={c.instanceId}
                            cardId={c.cardId}
                            uiLanguage={uiLanguage}
                            nt={nt}
                            selected={exploreKeepIds.includes(c.instanceId)}
                            onClick={() => toggleExploreCard(c.instanceId)}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={busy || exploreKeepIds.length !== me.pendingExploreKeep}
                        onClick={() => void onConfirmExplore(exploreKeepIds)}
                        className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black py-3 text-sm transition"
                      >
                        {nt.confirmExploreBtn(exploreKeepIds.length, me.pendingExploreKeep)}
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* FASE: CONSTRUIR */}
              {room.phase === 'build' && (
                <>
                  {me.phaseReady ? (
                    <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 p-4 text-center text-xs text-emerald-200 font-bold">
                      {nt.waitingOthers}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm font-black text-amber-300">{nt.buildTitle}</h2>
                        {me.chosenAction === 'build' && (
                          <span className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[10px] font-black text-emerald-200">
                            {nt.buildDiscountBadge}
                          </span>
                        )}
                      </div>

                      {!targetHandCard ? (
                        <>
                          <p className="text-xs text-slate-400">{nt.selectCardToBuild}</p>
                          <div className="space-y-2">
                            {me.hand.map((c) => {
                              const effCost = getEffectiveBuildCost(me, c.cardId);
                              const affordable = me.hand.length - 1 >= effCost;
                              return (
                                <NebulosaCardView
                                  key={c.instanceId}
                                  cardId={c.cardId}
                                  uiLanguage={uiLanguage}
                                  nt={nt}
                                  effectiveCost={effCost}
                                  disabled={!affordable}
                                  onClick={() => {
                                    setBuildTargetId(c.instanceId);
                                    setBuildDiscardIds([]);
                                  }}
                                />
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onSkipPhase()}
                            className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 text-xs transition"
                          >
                            {nt.skipBuildBtn}
                          </button>
                        </>
                      ) : (
                        <div className="space-y-2.5">
                          <NebulosaCardView
                            cardId={targetHandCard.cardId}
                            uiLanguage={uiLanguage}
                            nt={nt}
                            effectiveCost={targetEffectiveCost}
                            selected
                            onClick={() => {
                              setBuildTargetId(null);
                              setBuildDiscardIds([]);
                            }}
                          />
                          <p className="text-xs font-bold text-amber-200">
                            {canAffordTarget
                              ? nt.selectDiscardsPrompt(targetEffectiveCost, buildDiscardIds.length)
                              : nt.notEnoughCards}
                          </p>

                          {targetEffectiveCost > 0 && canAffordTarget && (
                            <div className="space-y-1.5">
                              {me.hand
                                .filter((c) => c.instanceId !== targetHandCard.instanceId)
                                .map((c) => (
                                  <NebulosaCardView
                                    key={c.instanceId}
                                    cardId={c.cardId}
                                    uiLanguage={uiLanguage}
                                    nt={nt}
                                    compact
                                    discardSelected={buildDiscardIds.includes(c.instanceId)}
                                    onClick={() => toggleDiscardCard(c.instanceId)}
                                  />
                                ))}
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setBuildTargetId(null);
                                setBuildDiscardIds([]);
                              }}
                              className="rounded-xl bg-slate-800 text-slate-200 font-bold py-2.5 text-xs"
                            >
                              {t.cancel}
                            </button>
                            <button
                              type="button"
                              disabled={
                                busy ||
                                !canAffordTarget ||
                                buildDiscardIds.length !== targetEffectiveCost
                              }
                              onClick={() =>
                                void onConfirmBuild(targetHandCard.instanceId, buildDiscardIds)
                              }
                              className="rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black py-2.5 text-xs"
                            >
                              {nt.confirmBuildBtn}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* FASE: VENDER */}
              {room.phase === 'sell' && (
                <>
                  {me.phaseReady ? (
                    <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 p-4 text-center text-xs text-emerald-200 font-bold">
                      {nt.waitingOthers}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm font-black text-purple-300">{nt.sellTitle}</h2>
                        <span className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[11px] font-black text-emerald-200">
                          ⚡ {cargoCount}
                        </span>
                      </div>
                      {me.chosenAction === 'sell' && !me.usedSellActionBonus && (
                        <div className="rounded-lg bg-amber-500/15 border border-amber-400/40 px-2.5 py-1.5 text-[11px] font-bold text-amber-200">
                          {nt.sellBonusActive}
                        </div>
                      )}

                      {cargoCount === 0 ? (
                        <p className="text-xs text-slate-400">{nt.noCargoLeft}</p>
                      ) : (
                        <div className="space-y-2">
                          {me.station
                            .filter((s) => Boolean(getCardDef(s.cardId).sellRule))
                            .map((s) => {
                              const def = getCardDef(s.cardId);
                              const rule = def.sellRule!;
                              const alreadyUsed = me.usedCommerceIds.includes(s.instanceId);
                              const enoughCargo = cargoCount >= rule.cargoCost;
                              return (
                                <div
                                  key={s.instanceId}
                                  className="rounded-xl bg-purple-950/50 border border-purple-500/50 p-2.5 flex items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-xl">{def.icon}</span>
                                    <div className="min-w-0">
                                      <div className="text-xs font-black text-white truncate">
                                        {def.title[uiLanguage]}
                                      </div>
                                      <div className="text-[10px] text-purple-200">
                                        {nt.sellBtn(rule.cargoCost, rule.vpGain, rule.cardDraw)}
                                      </div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={busy || alreadyUsed || !enoughCargo}
                                    onClick={() => void onExecuteSell(s.instanceId)}
                                    className="rounded-lg bg-purple-500 hover:bg-purple-400 disabled:opacity-40 text-white font-black px-3 py-1.5 text-xs shrink-0"
                                  >
                                    {alreadyUsed ? '✓' : nt.actions.sell.name}
                                  </button>
                                </div>
                              );
                            })}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onSkipPhase()}
                        className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold py-2.5 text-xs"
                      >
                        {nt.finishSellBtn}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* ABA 2: MINHA ESTAÇÃO (ou espiando adversário) */}
          {activeTab === 'station' && (
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white">
                  {peekingId
                    ? nt.viewingOpponent(viewedPlayer.name)
                    : `${nt.tabStation} (${nt.stationCountLabel(me.station.length)})`}
                </span>
                {peekingId && (
                  <button
                    type="button"
                    onClick={() => setPeekingId(null)}
                    className="rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-black text-slate-950"
                  >
                    {nt.backToMyStation}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {viewedPlayer.station.map((s) => (
                  <NebulosaCardView
                    key={s.instanceId}
                    cardId={s.cardId}
                    uiLanguage={uiLanguage}
                    nt={nt}
                    hasCargo={s.hasCargo}
                    compact
                  />
                ))}
              </div>
            </section>
          )}

          {/* ABA 3: MINHA MÃO */}
          {activeTab === 'hand' && (
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-2">
              <span className="text-xs font-black text-white">
                {nt.tabHand} ({me.hand.length})
              </span>
              <div className="space-y-2">
                {me.hand.map((c) => (
                  <NebulosaCardView
                    key={c.instanceId}
                    cardId={c.cardId}
                    uiLanguage={uiLanguage}
                    nt={nt}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <NebulosaHowToPlayModal
        open={howToPlayOpen}
        nt={nt}
        onClose={() => setHowToPlayOpen(false)}
      />
    </div>
  );
}
