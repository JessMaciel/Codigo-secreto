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
import { NebulosaGameScreen } from './components/NebulosaGameScreen';
import { NebulosaHomeScreen } from './components/NebulosaHomeScreen';
import { NebulosaLobbyScreen } from './components/NebulosaLobbyScreen';
import {
  applyNebulosaTimeout,
  chooseRoundAction,
  confirmBuildCard,
  confirmExploreSelection,
  executeSellWithCard,
  skipOrFinishPhase,
  startNebulosaMatch,
} from './game/engine';
import { getNebulosaTranslations } from './i18n/translations';
import {
  clearNebulosaSession,
  getNebulosaSavedSession,
  nebulosaService,
  saveNebulosaSession,
} from './services/nebulosaService';
import type {
  NebulosaActionId,
  NebulosaPlayer,
  NebulosaRoomState,
  NebulosaSettings,
} from './types';

interface EstacaoNebulosaAppProps {
  initialRoomCode: string | null;
  uiLanguage: UILanguage;
  t: Translations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onBackToHub: () => void;
}

export function EstacaoNebulosaApp({
  initialRoomCode,
  uiLanguage,
  t,
  onChangeUILanguage,
  onBackToHub,
}: EstacaoNebulosaAppProps) {
  const isOnline = nebulosaService.isRealtimeOnline();
  const playerId = useMemo(() => getOrCreatePlayerId(!isOnline), [isOnline]);
  const nt = useMemo(() => getNebulosaTranslations(uiLanguage), [uiLanguage]);

  const [room, setRoom] = useState<NebulosaRoomState | null>(null);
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

  const me: NebulosaPlayer | null = useMemo(() => {
    if (!room) return null;
    return room.players.find((p) => p.id === playerId) ?? null;
  }, [room, playerId]);

  useEffect(() => {
    if (!toastError) return;
    const timer = setTimeout(() => setToastError(null), 4000);
    return () => clearTimeout(timer);
  }, [toastError]);

  useEffect(() => {
    if (!room || !me) return;
    saveNebulosaSession({ playerId, nickname: me.name, roomCode: room.code });
  }, [playerId, room, me]);

  useEffect(() => {
    const saved = getNebulosaSavedSession();
    const targetCode = initialRoomCode || saved?.roomCode;
    const savedNick = saved?.nickname || getSavedNickname();
    if (!targetCode || !savedNick) return;

    let cancelled = false;
    setReconnecting(true);
    void nebulosaService
      .getRoom(targetCode)
      .then(async (existing) => {
        if (cancelled) return;
        if (!existing) {
          if (!initialRoomCode) clearNebulosaSession();
          return;
        }
        if (existing.players.some((p) => p.id === playerId)) {
          setRoom(existing);
          setRoomCodeInUrl(existing.code);
        } else if (existing.status === 'lobby') {
          const joined = await nebulosaService.joinRoom(existing.code, playerId, savedNick);
          if (!cancelled) {
            setRoom(joined);
            setRoomCodeInUrl(joined.code);
          }
        }
      })
      .catch(() => {
        // ignore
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
          const latest = await nebulosaService.getRoom(activeCode);
          if (!latest) {
            clearNebulosaSession();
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

  useEffect(() => {
    if (!room?.code) {
      setConnectionStatus(
        !isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)
          ? 'disconnected'
          : 'connected',
      );
      return;
    }

    return nebulosaService.subscribeRoom(
      room.code,
      (updated) => setRoom(updated),
      (status) => setConnectionStatus(status),
      () => {
        clearNebulosaSession();
        setRoom(null);
        setRoomCodeInUrl(null);
        setToastError(t.roomClosedNotice);
      },
    );
  }, [room?.code, isOnline, reconnectNonce, t.roomClosedNotice]);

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

  const commitState = async (producer: (cur: NebulosaRoomState) => NebulosaRoomState) => {
    if (!room) return;
    await runAction(async () => {
      // Busca estado mais recente antes de aplicar ação simultânea (evita colisão entre jogadores!)
      const latest = (await nebulosaService.getRoom(room.code)) ?? room;
      const next = producer(latest);
      const saved = await nebulosaService.updateState(room.code, next, latest.version);
      setRoom(saved);
    });
  };

  const handleCreateRoom = async (nickname: string, settings: NebulosaSettings) => {
    await runAction(async () => {
      saveNickname(nickname);
      const created = await nebulosaService.createRoom(playerId, nickname, settings);
      setRoom(created);
      setRoomCodeInUrl(created.code);
    });
  };

  const handleJoinRoom = async (nickname: string, code: string) => {
    await runAction(async () => {
      saveNickname(nickname);
      const joined = await nebulosaService.joinRoom(code, playerId, nickname);
      setRoom(joined);
      setRoomCodeInUrl(joined.code);
    });
  };

  const handleTimeoutPhase = useCallback(async (expectedEndsAt: string) => {
    const code = roomCodeRef.current;
    if (!code) return;
    try {
      const latest = await nebulosaService.getRoom(code);
      if (!latest) return;
      const next = applyNebulosaTimeout(latest, expectedEndsAt);
      if (next !== latest) {
        const saved = await nebulosaService.updateState(code, next, latest.version);
        setRoom(saved);
      }
    } catch {
      // silencioso
    }
  }, []);

  const handleLeaveRoom = async () => {
    if (!room) return;
    await runAction(async () => {
      await nebulosaService.leaveRoom(room.code, playerId);
      clearNebulosaSession();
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
        <NebulosaHomeScreen
          initialNickname={getSavedNickname() || getNebulosaSavedSession()?.nickname || ''}
          initialRoomCode={initialRoomCode}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          nt={nt}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onBackToHub={onBackToHub}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      ) : room.status === 'lobby' ? (
        <NebulosaLobbyScreen
          room={room}
          me={me}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          nt={nt}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onUpdateSettings={(settings) => commitState((cur) => ({ ...cur, settings }))}
          onStartMatch={() =>
            commitState((cur) => {
              soundEffects.clue();
              return startNebulosaMatch(cur, playerId);
            })
          }
          onLeaveRoom={handleLeaveRoom}
        />
      ) : (
        <NebulosaGameScreen
          room={room}
          me={me}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          nt={nt}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onChooseAction={(act: NebulosaActionId) =>
            commitState((cur) => {
              soundEffects.mark();
              return chooseRoundAction(cur, playerId, act);
            })
          }
          onConfirmExplore={(keepIds) =>
            commitState((cur) => confirmExploreSelection(cur, playerId, keepIds))
          }
          onConfirmBuild={(buildId, discardIds) =>
            commitState((cur) => confirmBuildCard(cur, playerId, buildId, discardIds))
          }
          onExecuteSell={(commId) =>
            commitState((cur) => executeSellWithCard(cur, playerId, commId))
          }
          onSkipPhase={() => commitState((cur) => skipOrFinishPhase(cur, playerId))}
          onTimeoutPhase={handleTimeoutPhase}
          onStartNewMatch={() =>
            commitState((cur) => {
              soundEffects.clue();
              return startNebulosaMatch(cur, playerId);
            })
          }
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </>
  );
}
