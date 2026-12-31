import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Copy,
  Dices,
  Eye,
  HelpCircle,
  LogOut,
  Package,
  RefreshCw,
  Sliders,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ConnectionStatusBadge } from '../../../components/ConnectionStatusBadge';
import { InviteButton } from '../../../components/InviteButton';
import { LanguageSelector } from '../../../components/LanguageSelector';
import type { Translations, UILanguage } from '../../../i18n/translations';
import type { RealtimeChannelState } from '../../../services/roomService';
import { buildShareableRoomUrl } from '../../../utils/playerIdentity';
import { isSoundMuted, setSoundMuted, soundEffects } from '../../../utils/soundEffects';
import {
  ALL_GOODS_TYPES,
  COINS_FOR_BONUS_TILE,
  getActivePlayer,
  getRankedPlayers,
  getValidActionsForDie,
  getValidBuildableHexes,
  MAX_STOCK_SIZE,
} from '../game/engine';
import { BUILDING_VISUALS, GOODS_VISUALS } from '../game/theme';
import type { AlamedaTranslations } from '../i18n/translations';
import type {
  AlamedaActionEvent,
  AlamedaPlayer,
  AlamedaRoomState,
  GoodsType,
} from '../types';
import { AlamedaHowToPlayModal } from './AlamedaHowToPlayModal';
import { HexBoard } from './HexBoard';

interface AlamedaGameScreenProps {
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
  onAdjustDie: (dieIndex: 0 | 1, delta: 1 | -1) => Promise<void>;
  onTakeMarket: (dieIndex: 0 | 1, slotIndex: number) => Promise<void>;
  onBuildTile: (dieIndex: 0 | 1 | null, stockIndex: number, hexId: number) => Promise<void>;
  onSkipCombo: () => Promise<void>;
  onDispatchGoods: (dieIndex: 0 | 1, goods: GoodsType) => Promise<void>;
  onRestTokens: (dieIndex: 0 | 1) => Promise<void>;
  onBuyWithCoins: (bay: number, slotIndex: number) => Promise<void>;
  onTimeoutTurn: (expectedTurnEndsAt: string) => Promise<void>;
  onStartNewMatch: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

export function AlamedaGameScreen({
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
  onAdjustDie,
  onTakeMarket,
  onBuildTile,
  onSkipCombo,
  onDispatchGoods,
  onRestTokens,
  onBuyWithCoins,
  onTimeoutTurn,
  onStartNewMatch,
  onLeaveRoom,
}: AlamedaGameScreenProps) {
  const [selectedDie, setSelectedDie] = useState<0 | 1 | null>(null);
  const [selectedStockIdx, setSelectedStockIdx] = useState<number | null>(null);
  const [coinBuyMode, setCoinBuyMode] = useState(false);
  const [peekingPlayerId, setPeekingPlayerId] = useState<string | null>(null);
  const [expandedRankId, setExpandedRankId] = useState<string | null>(null);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const lastBeepRef = useRef<number | null>(null);
  const timeoutTriggeredRef = useRef<string | null>(null);
  const prevActionIdRef = useRef<string | null>(room.lastAction?.id ?? null);
  const prevEpochRef = useRef<number>(room.epoch);
  const prevStatusRef = useRef(room.status);

  const isHost = room.hostId === me.id;
  const isFinished = room.status === 'finished';
  const activePlayer = getActivePlayer(room);
  const isMyTurn = !isFinished && activePlayer?.id === me.id;

  // Auto-seleciona o primeiro dado livre na sua vez
  useEffect(() => {
    if (!isMyTurn || me.freeBuildPending) {
      setSelectedDie(null);
      return;
    }
    if (selectedDie === null || me.diceUsed[selectedDie]) {
      if (!me.diceUsed[0]) setSelectedDie(0);
      else if (!me.diceUsed[1]) setSelectedDie(1);
      else setSelectedDie(null);
    }
  }, [isMyTurn, me.diceUsed, me.freeBuildPending, selectedDie]);

  // Limpa modo compra com moedas e seleção de estoque ao trocar turno
  useEffect(() => {
    setCoinBuyMode(false);
    setSelectedStockIdx(null);
  }, [room.turnNumber, me.freeBuildPending]);

  // Sons reativos a ações ao vivo / mudança de época / vitória
  useEffect(() => {
    const action = room.lastAction;
    if (action && action.id !== prevActionIdRef.current) {
      prevActionIdRef.current = action.id;
      if (action.type === 'district_bonus') soundEffects.districtComplete();
      else if (action.type === 'build_combo') soundEffects.combo();
      else if (action.type === 'build_tile') soundEffects.buildTile();
      else if (action.type === 'take_market' || action.type === 'buy_coins') soundEffects.takeTile();
      else if (action.type === 'dispatch_goods') soundEffects.correct();
      else if (action.type === 'turn_timeout') soundEffects.timeout();
    }
  }, [room.lastAction]);

  useEffect(() => {
    if (room.epoch > prevEpochRef.current) {
      soundEffects.epochEnd();
    }
    prevEpochRef.current = room.epoch;
  }, [room.epoch]);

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
        void onTimeoutTurn(endsAt);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [room.turnEndsAt, isFinished, onTimeoutTurn]);

  const dieOptions = useMemo(() => {
    if (!isMyTurn || me.freeBuildPending || selectedDie === null) return null;
    return getValidActionsForDie(room, me.id, selectedDie);
  }, [room, me.id, me.freeBuildPending, isMyTurn, selectedDie]);

  // Hexágonos destacados no meu mapa (para construir com dado ou combo gratuito do Sobrado)
  const highlightedHexIds = useMemo(() => {
    if (!isMyTurn || peekingPlayerId) return [];
    if (me.freeBuildPending) {
      if (selectedStockIdx !== null && me.stock[selectedStockIdx]) {
        return getValidBuildableHexes(me.board, me.stock[selectedStockIdx], null);
      }
      // Se nenhum item do estoque foi selecionado ainda, destaca todos os hexágonos possíveis
      const all = new Set<number>();
      me.stock.forEach((tile) => {
        getValidBuildableHexes(me.board, tile, null).forEach((h) => all.add(h));
      });
      return Array.from(all);
    }

    if (!dieOptions) return [];
    if (selectedStockIdx !== null) {
      const match = dieOptions.buildOptions.find((o) => o.stockIndex === selectedStockIdx);
      return match ? match.hexIds : [];
    }
    const all = new Set<number>();
    dieOptions.buildOptions.forEach((o) => o.hexIds.forEach((h) => all.add(h)));
    return Array.from(all);
  }, [isMyTurn, peekingPlayerId, me.freeBuildPending, me.stock, me.board, selectedStockIdx, dieOptions]);

  const handleHexClick = async (hexId: number) => {
    if (!isMyTurn || busy) return;

    if (me.freeBuildPending) {
      // Encontra a peça de estoque selecionada ou a primeira compatível
      let sIdx = selectedStockIdx;
      if (
        sIdx === null ||
        !me.stock[sIdx] ||
        !getValidBuildableHexes(me.board, me.stock[sIdx], null).includes(hexId)
      ) {
        sIdx = me.stock.findIndex((tile) =>
          getValidBuildableHexes(me.board, tile, null).includes(hexId),
        );
      }
      if (sIdx >= 0) {
        await onBuildTile(null, sIdx, hexId);
        setSelectedStockIdx(null);
      }
      return;
    }

    if (selectedDie === null || !dieOptions) return;
    let sIdx = selectedStockIdx;
    if (
      sIdx === null ||
      !dieOptions.buildOptions.some((o) => o.stockIndex === sIdx && o.hexIds.includes(hexId))
    ) {
      const found = dieOptions.buildOptions.find((o) => o.hexIds.includes(hexId));
      sIdx = found ? found.stockIndex : null;
    }
    if (sIdx !== null) {
      await onBuildTile(selectedDie, sIdx, hexId);
      setSelectedStockIdx(null);
    }
  };

  const formatAction = (action: AlamedaActionEvent): string => {
    const bName = action.building ? at.buildings[action.building].name : '';
    if (action.type === 'take_market') return at.actionTakeMarket(action.actorName, bName, action.bay ?? 1);
    if (action.type === 'build_tile') return at.actionBuild(action.actorName, bName, action.points ?? 0);
    if (action.type === 'build_combo') return at.actionBuildCombo(action.actorName, bName);
    if (action.type === 'district_bonus') return at.actionDistrictBonus(action.actorName, bName, action.points ?? 0);
    if (action.type === 'dispatch_goods') {
      const gName = action.goods ? at.goods[action.goods] : '';
      return at.actionDispatch(action.actorName, action.sacks ?? 0, gName, action.points ?? 0);
    }
    if (action.type === 'rest_tokens') return at.actionRest(action.actorName);
    if (action.type === 'buy_coins') return at.actionBuyCoins(action.actorName, bName, action.bay ?? 1);
    return at.actionTimeout(action.actorName);
  };

  const formatTimer = (secs: number) =>
    `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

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

  const viewedPlayer = peekingPlayerId
    ? room.players.find((p) => p.id === peekingPlayerId) ?? me
    : me;
  const rankedPlayers = useMemo(() => getRankedPlayers(room), [room]);
  const canBuyWithCoins =
    isMyTurn &&
    !me.freeBuildPending &&
    !me.boughtWithCoinsThisTurn &&
    me.coins >= COINS_FOR_BONUS_TILE &&
    me.stock.length < MAX_STOCK_SIZE;

  return (
    <div className="min-h-dvh flex flex-col max-w-2xl mx-auto px-2 sm:px-4 py-2 pb-6 gap-2">
      {/* Cabeçalho compacto em 2 linhas (nunca corta em 360–430px) */}
      <header className="flex flex-col gap-1.5 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-950 border border-slate-800 px-2 py-1 text-xs font-black tracking-widest text-amber-400"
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

          <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-950/70 border border-emerald-500/40 px-2 py-1 text-[11px] font-black text-emerald-200">
            <span>{at.epochLabel(room.epoch, room.totalEpochs)}</span>
            <span className="opacity-50">•</span>
            <span>{at.roundLabel(room.round)}</span>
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
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300"
              title={at.howToPlay}
              aria-label={at.howToPlay}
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

      {/* Barra compacta de placar de todos os jogadores (toque para espiar mapa!) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {room.turnOrder.map((pid) => {
          const p = room.players.find((x) => x.id === pid);
          if (!p) return null;
          const isActive = !isFinished && activePlayer?.id === p.id;
          const isViewing = viewedPlayer.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeekingPlayerId(p.id === me.id ? null : p.id)}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left shrink-0 transition ${
                isActive
                  ? 'bg-emerald-950/80 border-emerald-400 ring-1 ring-emerald-400 text-white'
                  : isViewing
                    ? 'bg-slate-800 border-amber-400/60 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: p.color }}
              />
              <div className="leading-tight">
                <div className="text-[11px] font-bold flex items-center gap-1">
                  <span className="max-w-[70px] truncate">{p.name}</span>
                  {p.id !== me.id && <Eye className="w-2.5 h-2.5 opacity-60" />}
                </div>
                <div className="text-[10px] text-amber-300 font-black tabular-nums">
                  {p.score} pts • 🪙{p.coins}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Banner de Fim de Partida + Ranking 1º ao 6º */}
      {isFinished ? (
        <section className="rounded-2xl bg-gradient-to-b from-amber-500/15 to-slate-900 border border-amber-400/60 p-3.5 space-y-3">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 text-amber-300 font-black text-sm uppercase tracking-wider">
              <Trophy className="w-4 h-4" />
              <span>{at.matchFinished}</span>
            </div>
            {rankedPlayers[0] && (
              <p className="text-base font-black text-white">
                {at.winnerBanner(rankedPlayers[0].name, rankedPlayers[0].score)}
              </p>
            )}
          </div>

          <ul className="space-y-1.5">
            {rankedPlayers.map((p, idx) => {
              const expanded = expandedRankId === p.id;
              const sb = p.scoreBreakdown;
              return (
                <li
                  key={p.id}
                  className={`rounded-xl border ${
                    p.id === me.id
                      ? 'bg-emerald-950/40 border-emerald-400/60'
                      : 'bg-slate-950/70 border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedRankId(expanded ? null : p.id)}
                    className="w-full flex items-center justify-between px-3 py-2 text-left"
                  >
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
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                      <span className="text-sm font-bold text-white truncate">
                        {p.name} {p.id === me.id && <span className="text-emerald-400 text-xs">{t.youTag}</span>}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-sm font-black text-amber-300 tabular-nums">{p.score} pts</span>
                      {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                    </div>
                  </button>
                  {expanded && (
                    <div className="px-3 pb-2.5 pt-1 border-t border-slate-800/70 flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-300">
                      <span className="rounded bg-slate-900 px-1.5 py-0.5">{at.scoreBuildings}: +{sb.buildings}</span>
                      <span className="rounded bg-slate-900 px-1.5 py-0.5">{at.scoreFarmCombos}: +{sb.farmCombos}</span>
                      <span className="rounded bg-slate-900 px-1.5 py-0.5">{at.scoreDistricts}: +{sb.districts}</span>
                      <span className="rounded bg-slate-900 px-1.5 py-0.5">{at.scoreGoodsDelivered}: +{sb.goodsDelivered}</span>
                      <span className="rounded bg-slate-900 px-1.5 py-0.5">{at.scoreEndCoins}: +{sb.endCoins}</span>
                      <span className="rounded bg-slate-900 px-1.5 py-0.5">{at.scoreEndGoods}: +{sb.endGoods}</span>
                      <span className="rounded bg-slate-900 px-1.5 py-0.5">{at.scoreEndLargestGroup}: +{sb.endLargestGroup}</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {isHost && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onStartNewMatch()}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-2.5 text-xs sm:text-sm transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{at.newMatchSameGroup}</span>
            </button>
          )}
        </section>
      ) : (
        /* Banner de Turno + Timer */
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
            isMyTurn
              ? 'bg-emerald-950/60 border-emerald-400/70 text-emerald-100'
              : 'bg-slate-900 border-slate-800 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm font-bold">
            <Dices className={`w-4 h-4 shrink-0 ${isMyTurn ? 'text-emerald-400' : 'text-slate-500'}`} />
            <span className="truncate">
              {isMyTurn ? at.yourTurn : at.waitingForTurn(activePlayer?.name ?? '...')}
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

      {/* Painel de última ação ao vivo */}
      {room.lastAction && (
        <div className="flex items-center gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">{formatAction(room.lastAction)}</span>
        </div>
      )}

      {/* Banner de Combo do Sobrado */}
      {isMyTurn && me.freeBuildPending && (
        <div className="rounded-xl bg-orange-950/70 border-2 border-orange-400 p-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-orange-100 flex-1">{at.comboBanner}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onSkipCombo()}
            className="rounded-lg bg-slate-900 border border-orange-400/50 px-2.5 py-1 text-xs font-bold text-orange-200"
          >
            {at.skipCombo}
          </button>
        </div>
      )}

      {/* MERCADO CENTRAL (6 Baias numeradas 1–6) */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-300">
            {at.marketTitle}
          </span>
          {coinBuyMode ? (
            <button
              type="button"
              onClick={() => setCoinBuyMode(false)}
              className="text-[11px] font-bold text-rose-300 underline"
            >
              {at.cancel}
            </button>
          ) : dieOptions?.canTakeFromBay ? (
            <span className="text-[10px] font-bold text-amber-300">
              {at.tapBayHint(dieOptions.dieValue)}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((bay) => {
            const tiles = room.market[String(bay)] ?? [];
            const isDieTarget =
              !coinBuyMode && Boolean(dieOptions?.canTakeFromBay && dieOptions.dieValue === bay);
            const isCoinTarget = coinBuyMode && tiles.length > 0;
            const activeBay = isDieTarget || isCoinTarget;

            return (
              <div
                key={bay}
                className={`rounded-xl border p-1.5 transition ${
                  activeBay
                    ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/70'
                    : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-slate-800 text-[10px] font-black text-amber-300">
                    {bay}
                  </span>
                  <span className="text-[9px] text-slate-500">{tiles.length}</span>
                </div>
                <div className="flex flex-wrap gap-1 min-h-[28px] items-center">
                  {tiles.length === 0 ? (
                    <span className="text-[9px] text-slate-600 italic">{at.emptyBay}</span>
                  ) : (
                    tiles.map((tile, slotIdx) => {
                      const vis = BUILDING_VISUALS[tile];
                      return (
                        <button
                          key={`${bay}-${slotIdx}`}
                          type="button"
                          disabled={!activeBay || busy}
                          onClick={() => {
                            if (coinBuyMode) {
                              setCoinBuyMode(false);
                              void onBuyWithCoins(bay, slotIdx);
                            } else if (isDieTarget && selectedDie !== null) {
                              void onTakeMarket(selectedDie, slotIdx);
                            }
                          }}
                          title={`${at.buildings[tile].name}: ${at.buildings[tile].effect}`}
                          className={`inline-flex items-center gap-0.5 rounded-lg border px-1.5 py-0.5 text-[11px] font-bold transition ${vis.bg} ${vis.border} ${vis.text} ${
                            activeBay
                              ? 'cursor-pointer hover:scale-105 active:scale-95 shadow'
                              : 'opacity-85 cursor-default'
                          }`}
                        >
                          <span>{vis.symbol}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TABULEIRO HEXAGONAL (Meu mapa ou espiando adversário) */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-2.5 space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5 text-xs font-black text-white">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: viewedPlayer.color }}
            />
            <span>
              {peekingPlayerId
                ? at.viewingOpponentMap(viewedPlayer.name)
                : at.yourMapTitle}
            </span>
          </div>
          {peekingPlayerId ? (
            <button
              type="button"
              onClick={() => setPeekingPlayerId(null)}
              className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-black text-slate-950"
            >
              {at.backToMyMap}
            </button>
          ) : highlightedHexIds.length > 0 ? (
            <span className="text-[10px] font-bold text-amber-300">{at.tapHexHint}</span>
          ) : null}
        </div>

        <HexBoard
          board={viewedPlayer.board}
          completedDistricts={viewedPlayer.completedDistricts}
          highlightedHexIds={highlightedHexIds}
          t={at}
          onHexClick={(hexId) => void handleHexClick(hexId)}
        />
      </section>

      {/* PAINEL PESSOAL: Dados, Estoque, Armazém e Ações */}
      {!isFinished && (
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-3">
          {/* Dados + Recursos */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* 2 Dados Pessoais */}
            <div className="flex items-center gap-2">
              {([0, 1] as const).map((dIdx) => {
                const used = me.diceUsed[dIdx];
                const val = me.dice[dIdx];
                const isSel = selectedDie === dIdx && isMyTurn && !used && !me.freeBuildPending;
                return (
                  <div key={dIdx} className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      disabled={!isMyTurn || used || me.freeBuildPending || busy}
                      onClick={() => {
                        setCoinBuyMode(false);
                        setSelectedStockIdx(null);
                        setSelectedDie(dIdx);
                      }}
                      className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-black transition ${
                        used
                          ? 'bg-slate-950 border-slate-800 text-slate-600 line-through'
                          : isSel
                            ? 'bg-amber-400 border-white text-slate-950 scale-105 shadow-lg shadow-amber-500/30'
                            : 'bg-slate-950 border-slate-600 text-white hover:border-amber-400'
                      }`}
                    >
                      {val}
                    </button>
                    {/* Botões -1 / +1 com ficha de ajuste */}
                    {isMyTurn && !used && !me.freeBuildPending && me.adjustTokens > 0 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onAdjustDie(dIdx, -1)}
                          className="rounded bg-teal-900/80 hover:bg-teal-700 border border-teal-500/50 px-1.5 py-0.5 text-[10px] font-black text-teal-100"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onAdjustDie(dIdx, 1)}
                          className="rounded bg-teal-900/80 hover:bg-teal-700 border border-teal-500/50 px-1.5 py-0.5 text-[10px] font-black text-teal-100"
                        >
                          +1
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Recursos: Fichas de Ajuste, Moedas, Armazém */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center gap-1 rounded-lg bg-teal-950/70 border border-teal-500/40 px-2 py-1 text-xs font-black text-teal-200">
                <Sliders className="w-3.5 h-3.5" />
                <span>{me.adjustTokens}</span>
              </div>
              <div className="inline-flex items-center gap-1 rounded-lg bg-amber-950/70 border border-amber-500/40 px-2 py-1 text-xs font-black text-amber-200">
                <Coins className="w-3.5 h-3.5" />
                <span>{me.coins}</span>
              </div>
              {ALL_GOODS_TYPES.map((g) => (
                <div
                  key={g}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-black ${GOODS_VISUALS[g].badge}`}
                  title={at.goods[g]}
                >
                  <span>{GOODS_VISUALS[g].symbol}</span>
                  <span>{me.goods[g]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Estoque Pessoal (até 3 peças) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Package className="w-3.5 h-3.5 text-amber-400" />
                {at.stockTitle(me.stock.length)}
              </span>
            </div>
            {me.stock.length === 0 ? (
              <p className="text-[11px] text-slate-500 italic">{at.stockEmpty}</p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {me.stock.map((tile, idx) => {
                  const vis = BUILDING_VISUALS[tile];
                  const canBuildThis = isMyTurn && (
                    me.freeBuildPending
                      ? getValidBuildableHexes(me.board, tile, null).length > 0
                      : Boolean(dieOptions?.buildOptions.some((o) => o.stockIndex === idx))
                  );
                  const isSelected = selectedStockIdx === idx;
                  return (
                    <button
                      key={`${tile}-${idx}`}
                      type="button"
                      disabled={!canBuildThis || busy}
                      onClick={() => setSelectedStockIdx(isSelected ? null : idx)}
                      className={`rounded-xl border p-2 text-left transition ${vis.bg} ${vis.border} ${
                        isSelected
                          ? 'ring-2 ring-amber-400 scale-[1.02]'
                          : canBuildThis
                            ? 'hover:border-amber-300'
                            : 'opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-1 text-xs font-black text-white">
                        <span>{vis.symbol}</span>
                        <span className="truncate">{at.buildings[tile].short}</span>
                      </div>
                      <div className="text-[9px] text-slate-300/90 line-clamp-1 mt-0.5">
                        {at.buildings[tile].effect}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ações rápidas com o dado selecionado ou 2 moedas */}
          {isMyTurn && !me.freeBuildPending && (
            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800">
              {selectedDie !== null && !me.diceUsed[selectedDie] && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onRestTokens(selectedDie)}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-950 hover:bg-teal-900 border border-teal-500/50 px-2.5 py-1.5 text-[11px] font-bold text-teal-100"
                  >
                    <Sliders className="w-3 h-3" />
                    <span>{at.restForTokensBtn}</span>
                  </button>

                  {dieOptions?.dispatchableGoods.map((g) => (
                    <button
                      key={g}
                      type="button"
                      disabled={busy}
                      onClick={() => void onDispatchGoods(selectedDie, g)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 px-2.5 py-1.5 text-[11px] font-bold text-amber-200"
                    >
                      <span>{GOODS_VISUALS[g].symbol}</span>
                      <span>{at.dispatchBtn(at.goods[g], me.goods[g])}</span>
                    </button>
                  ))}
                </>
              )}

              {canBuyWithCoins && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setCoinBuyMode((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                    coinBuyMode
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 text-amber-300 border-amber-500/50 hover:bg-amber-500/15'
                  }`}
                >
                  <Coins className="w-3 h-3" />
                  <span>{coinBuyMode ? at.buyWithCoinsActive : at.buyWithCoinsBtn}</span>
                </button>
              )}
            </div>
          )}
        </section>
      )}

      <AlamedaHowToPlayModal
        open={howToPlayOpen}
        t={at}
        onClose={() => setHowToPlayOpen(false)}
      />
    </div>
  );
}
