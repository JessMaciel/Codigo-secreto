import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations, UILanguage } from '../../i18n/translations';
import type { RealtimeChannelState } from '../../services/roomService';
import {
  getOrCreatePlayerId,
  getSavedNickname,
  saveNickname,
  setRoomCodeInUrl,
} from '../../utils/playerIdentity';
import { soundEffects } from '../../utils/soundEffects';
import { AlamedaGameScreen } from './components/AlamedaGameScreen';
import { AlamedaHomeScreen } from './components/AlamedaHomeScreen';
import { AlamedaLobbyScreen } from './components/AlamedaLobbyScreen';
import {
  actionBuildTile,
  actionBuyWithCoins,
  actionDispatchGoods,
  actionRestForTokens,
  actionSkipFreeBuild,
  actionTakeFromMarket,
  adjustDie,
  applyAlamedaTimeout,
  startAlamedaMatch,
} from './game/engine';
import { getAlamedaTranslations } from './i18n/translations';
import {
  alamedaService,
  clearAlamedaSession,
  getAlamedaSavedSession,
  saveAlamedaSession,
} from './services/alamedaService';
import type { AlamedaPlayer, AlamedaRoomState, AlamedaSettings, GoodsType } from './types';

interface AlamedaColonialAppProps {
  initialRoomCode: string | null;
  uiLanguage: UILanguage;
  t: Translations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onBackToHub: () => void;
}

export function AlamedaColonialApp({
  initialRoomCode,
  uiLanguage,
  t,
  onChangeUILanguage,
  onBackToHub,
}: AlamedaColonialAppProps) {
  const isOnline = alamedaService.isRealtimeOnline();
  const playerId = useMemo(() => getOrCreatePlayerId(!isOnline), [isOnline]);
  const at = useMemo(() => getAlamedaTranslations(uiLanguage), [uiLanguage]);

  const [room, setRoom] = useState<AlamedaRoomState | null>(null);
  const [busy, setBusy] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [toastError, setToastError] = useState<string | null>(null);
  const [reconnectNonce, setReconnectNonce] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState<RealtimeChannelState>(() => {
    if (!isOnline) return 'disconnected';
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 'disconnected';
    return 'connected';
  });

  const roomCodeRef = useRef<string | null>(null);
  roomCodeRef.current = room?.code ?? null;
  const reconnectingRef = useRef(false);
  const lastReconnectAtRef = useRef(0);

  const me: AlamedaPlayer | null = useMemo(() => {
    if (!room) return null;
    return room.players.find((p) => p.id === playerId) ?? null;
  }, [room, playerId]);

  useEffect(() => {
    if (!toastError) return;
    const timer = setTimeout(() => setToastError(null), 4000);
    return () => clearTimeout(timer);
  }, [toastError]);

  // Salva sessão no localStorage
  useEffect(() => {
    if (!room || !me) return;
    saveAlamedaSession({ playerId, nickname: me.name, roomCode: room.code });
  }, [playerId, room, me]);

  // Reentrada automática na última sala salva de Alameda Colonial
  useEffect(() => {
    const saved = getAlamedaSavedSession();
    const targetCode = initialRoomCode || saved?.roomCode;
    const savedNick = saved?.nickname || getSavedNickname();
    if (!targetCode || !savedNick) return;

    let cancelled = false;
    setReconnecting(true);
    void alamedaService
      .getRoom(targetCode)
      .then(async (existing) => {
        if (cancelled) return;
        if (!existing) {
          if (!initialRoomCode) clearAlamedaSession();
          return;
        }
        if (existing.players.some((p) => p.id === playerId)) {
          setRoom(existing);
          setRoomCodeInUrl(existing.code);
        } else if (existing.status === 'lobby') {
          const joined = await alamedaService.joinRoom(existing.code, playerId, savedNick);
          if (!cancelled) {
            setRoom(joined);
            setRoomCodeInUrl(joined.code);
          }
        }
      })
      .catch(() => {
        // silencioso
      })
      .finally(() => {
        if (!cancelled) setReconnecting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialRoomCode, playerId]);

  const reconnectNow = useCallback(
    async (force = false) => {
      if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        setConnectionStatus('disconnected');
        return;
      }
      const now = Date.now();
      if (reconnectingRef.current) return;
      if (!force && now - lastReconnectAtRef.current < 1200) return;

      reconnectingRef.current = true;
      lastReconnectAtRef.current = now;
      setReconnecting(true);
      setConnectionStatus('reconnecting');

      try {
        const activeCode = roomCodeRef.current;
        if (activeCode) {
          const latest = await alamedaService.getRoom(activeCode);
          if (!latest) {
            clearAlamedaSession();
            setRoom(null);
            setRoomCodeInUrl(null);
            setToastError(t.roomClosedNotice);
            setConnectionStatus('connected');
            return;
          }
          setRoom(latest);
          setReconnectNonce((n) => n + 1);
        } else {
          setConnectionStatus('connected');
        }
      } catch {
        setConnectionStatus('disconnected');
      } finally {
        reconnectingRef.current = false;
        setReconnecting(false);
      }
    },
    [isOnline, t.roomClosedNotice],
  );

  // Realtime subscription
  useEffect(() => {
    if (!room?.code) {
      setConnectionStatus(
        !isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)
          ? 'disconnected'
          : 'connected',
      );
      return;
    }

    return alamedaService.subscribeRoom(
      room.code,
      (updated) => setRoom(updated),
      (status) => setConnectionStatus(status),
      () => {
        clearAlamedaSession();
        setRoom(null);
        setRoomCodeInUrl(null);
        setToastError(t.roomClosedNotice);
      },
    );
  }, [room?.code, isOnline, reconnectNonce, t.roomClosedNotice]);

  // Background resume listeners (mobile)
  useEffect(() => {
    const handleResume = () => {
      if (document.visibilityState === 'hidden') return;
      if (!isOnline || !navigator.onLine) {
        setConnectionStatus('disconnected');
        return;
      }
      if (roomCodeRef.current) void reconnectNow(false);
      else setConnectionStatus('connected');
    };
    const handleOffline = () => setConnectionStatus('disconnected');

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);
    window.addEventListener('online', handleResume);
    window.addEventListener('offline', handleOffline);
    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('online', handleResume);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isOnline, reconnectNow]);

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setToastError(null);
    try {
      await fn();
    } catch (err) {
      setToastError(err instanceof Error ? err.message : 'Error.');
    } finally {
      setBusy(false);
    }
  };

  const commitState = async (producer: (cur: AlamedaRoomState) => AlamedaRoomState) => {
    if (!room) return;
    await runAction(async () => {
      const next = producer(room);
      const saved = await alamedaService.updateState(room.code, next, room.version);
      setRoom(saved);
    });
  };

  const handleCreateRoom = async (nickname: string, settings: AlamedaSettings) => {
    await runAction(async () => {
      saveNickname(nickname);
      const created = await alamedaService.createRoom(playerId, nickname, settings);
      setRoom(created);
      setRoomCodeInUrl(created.code);
    });
  };

  const handleJoinRoom = async (nickname: string, code: string) => {
    await runAction(async () => {
      saveNickname(nickname);
      const joined = await alamedaService.joinRoom(code, playerId, nickname);
      setRoom(joined);
      setRoomCodeInUrl(joined.code);
    });
  };

  const handleTimeoutTurn = useCallback(async (expectedTurnEndsAt: string) => {
    const code = roomCodeRef.current;
    if (!code) return;
    try {
      const latest = await alamedaService.getRoom(code);
      if (!latest) return;
      const next = applyAlamedaTimeout(latest, expectedTurnEndsAt);
      if (next !== latest) {
        const saved = await alamedaService.updateState(code, next, latest.version);
        setRoom(saved);
      }
    } catch {
      // silencioso
    }
  }, []);

  const handleLeaveRoom = async () => {
    if (!room) return;
    await runAction(async () => {
      await alamedaService.leaveRoom(room.code, playerId);
      clearAlamedaSession();
      setRoom(null);
      setRoomCodeInUrl(null);
    });
  };

  const handleManualReconnect = useCallback(() => reconnectNow(true), [reconnectNow]);

  return (
    <>
      {toastError && (
        <div
          role="alert"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] w-[92%] max-w-md rounded-xl bg-rose-600 text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-2xl border border-rose-400 text-center"
        >
          {toastError}
        </div>
      )}

      {!room || !me ? (
        <AlamedaHomeScreen
          initialNickname={getSavedNickname() || getAlamedaSavedSession()?.nickname || ''}
          initialRoomCode={initialRoomCode}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          at={at}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onBackToHub={onBackToHub}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      ) : room.status === 'lobby' ? (
        <AlamedaLobbyScreen
          room={room}
          me={me}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          at={at}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onUpdateSettings={(settings) =>
            commitState((cur) => ({ ...cur, settings }))
          }
          onStartMatch={() =>
            commitState((cur) => {
              soundEffects.diceRoll();
              return startAlamedaMatch(cur, playerId);
            })
          }
          onLeaveRoom={handleLeaveRoom}
        />
      ) : (
        <AlamedaGameScreen
          room={room}
          me={me}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          at={at}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onAdjustDie={(dIdx, delta) =>
            commitState((cur) => {
              soundEffects.mark();
              return adjustDie(cur, playerId, dIdx, delta);
            })
          }
          onTakeMarket={(dIdx, slotIdx) =>
            commitState((cur) => actionTakeFromMarket(cur, playerId, dIdx, slotIdx))
          }
          onBuildTile={(dIdx, stockIdx, hexId) =>
            commitState((cur) => actionBuildTile(cur, playerId, dIdx, stockIdx, hexId))
          }
          onSkipCombo={() =>
            commitState((cur) => actionSkipFreeBuild(cur, playerId))
          }
          onDispatchGoods={(dIdx, goods: GoodsType) =>
            commitState((cur) => actionDispatchGoods(cur, playerId, dIdx, goods))
          }
          onRestTokens={(dIdx) =>
            commitState((cur) => {
              soundEffects.mark();
              return actionRestForTokens(cur, playerId, dIdx);
            })
          }
          onBuyWithCoins={(bay, slotIdx) =>
            commitState((cur) => actionBuyWithCoins(cur, playerId, bay, slotIdx))
          }
          onTimeoutTurn={handleTimeoutTurn}
          onStartNewMatch={() =>
            commitState((cur) => {
              soundEffects.diceRoll();
              return startAlamedaMatch(cur, playerId);
            })
          }
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </>
  );
}
