import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBoardScreen } from './components/GameBoardScreen';
import { GameHubScreen } from './components/GameHubScreen';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { AlamedaColonialApp } from './games/alameda-colonial/AlamedaColonialApp';
import {
  detectRoomGameType,
  getAlamedaSavedSession,
} from './games/alameda-colonial/services/alamedaService';
import type { GameType } from './games/alameda-colonial/types';
import { EstacaoNebulosaApp } from './games/estacao-nebulosa/EstacaoNebulosaApp';
import { getNebulosaSavedSession } from './games/estacao-nebulosa/services/nebulosaService';
import { calculateMatchScores, mergeScoreboards } from './game/engine';
import {
  getSavedUILanguage,
  getTranslations,
  saveUILanguage,
  type Translations,
  type UILanguage,
} from './i18n/translations';
import { roomService, type RealtimeChannelState } from './services/roomService';
import type {
  CardRole,
  ClueCount,
  NewRoundMode,
  Player,
  PlayerPresence,
  PlayerRole,
  PublicRoomState,
  RoomSettings,
  TeamId,
} from './types/game';
import {
  clearSavedRoomSession,
  getOrCreatePlayerId,
  getRoomCodeFromUrl,
  getSavedNickname,
  getSavedSession,
  saveNickname,
  saveSession,
  setRoomCodeInUrl,
} from './utils/playerIdentity';
import { registerAudioUnlock, soundEffects } from './utils/soundEffects';

interface CodigoSecretoAppProps {
  initialRoomCode: string | null;
  uiLanguage: UILanguage;
  t: Translations;
  onChangeUILanguage: (lang: UILanguage) => void;
  onBackToHub: () => void;
}

function CodigoSecretoApp({
  initialRoomCode,
  uiLanguage,
  t,
  onChangeUILanguage,
  onBackToHub,
}: CodigoSecretoAppProps) {
  const isOnline = roomService.isRealtimeOnline();
  const playerId = useMemo(() => getOrCreatePlayerId(!isOnline), [isOnline]);

  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [spymasterKey, setSpymasterKey] = useState<CardRole[] | null>(null);
  const [presenceMap, setPresenceMap] = useState<Record<string, PlayerPresence>>({});
  const [myMarkedCard, setMyMarkedCard] = useState<number | null>(null);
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
  const presenceControllerRef = useRef<{
    updatePresence: (patch: Partial<PlayerPresence>) => void;
    unsubscribe: () => void;
  } | null>(null);

  const me: Player | null = useMemo(() => {
    if (!room) return null;
    return room.players.find((p) => p.id === playerId) ?? null;
  }, [room, playerId]);

  const showError = (err: unknown) => {
    const message = err instanceof Error ? err.message : 'Error.';
    setToastError(message);
  };

  const clearRoomClosed = useCallback(() => {
    clearSavedRoomSession();
    setRoom(null);
    setSpymasterKey(null);
    setMyMarkedCard(null);
    setRoomCodeInUrl(null);
    setToastError(t.roomClosedNotice);
  }, [t.roomClosedNotice]);

  useEffect(() => {
    registerAudioUnlock();
  }, []);

  useEffect(() => {
    if (!toastError) return;
    const timer = setTimeout(() => setToastError(null), 4500);
    return () => clearTimeout(timer);
  }, [toastError]);

  // Persiste sessão do jogador no localStorage
  useEffect(() => {
    if (!room || !me) return;
    saveSession({
      playerId,
      nickname: me.name,
      roomCode: room.code,
      team: me.team,
      role: me.role,
    });
  }, [playerId, room, me]);

  // Reentrada automática na última sala salva ao recarregar no celular
  useEffect(() => {
    const saved = getSavedSession();
    if (!saved?.roomCode || !saved.nickname) return;
    if (initialRoomCode && initialRoomCode !== saved.roomCode) return;

    let cancelled = false;
    setReconnecting(true);
    void roomService
      .getRoom(saved.roomCode)
      .then(async (existing) => {
        if (cancelled) return;
        if (!existing) {
          clearSavedRoomSession();
          return;
        }
        const alreadyInRoom = existing.players.some((p) => p.id === playerId);
        if (alreadyInRoom) {
          setRoom(existing);
          setRoomCodeInUrl(existing.code);
        } else {
          const rejoined = await roomService.joinRoom(existing.code, {
            id: playerId,
            name: saved.nickname,
            team: saved.team,
            role: saved.role,
            isHost: false,
            joinedAt: new Date().toISOString(),
          });
          if (!cancelled) {
            setRoom(rejoined);
            setRoomCodeInUrl(rejoined.code);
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
          const latest = await roomService.getRoom(activeCode);
          if (!latest) {
            clearRoomClosed();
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
    [isOnline, clearRoomClosed],
  );

  // Assina atualizações da sala em tempo real (incluindo DELETE)
  useEffect(() => {
    if (!room?.code) {
      setConnectionStatus(
        !isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)
          ? 'disconnected'
          : 'connected',
      );
      return;
    }

    const unsubscribe = roomService.subscribeRoom(
      room.code,
      (updated) => setRoom(updated),
      (status) => setConnectionStatus(status),
      () => clearRoomClosed(),
    );

    return unsubscribe;
  }, [room?.code, isOnline, reconnectNonce, clearRoomClosed]);

  // Assina presença em tempo real + marcação ao vivo de cartas
  useEffect(() => {
    if (!room?.code || !me) {
      setPresenceMap({});
      return;
    }

    const controller = roomService.subscribePresence(
      room.code,
      {
        playerId,
        name: me.name,
        team: me.team,
        role: me.role,
        markedCardIndex: myMarkedCard,
        status: 'online',
        updatedAt: new Date().toISOString(),
      },
      (map) => setPresenceMap(map),
    );
    presenceControllerRef.current = controller;

    return () => {
      controller.unsubscribe();
      presenceControllerRef.current = null;
    };
  }, [room?.code, me?.id, reconnectNonce]);

  // Propaga alterações de equipe/papel/marcação para a presença ao vivo
  useEffect(() => {
    if (!me) return;
    presenceControllerRef.current?.updatePresence({
      name: me.name,
      team: me.team,
      role: me.role,
      markedCardIndex: myMarkedCard,
      status: connectionStatus === 'reconnecting' ? 'reconnecting' : 'online',
    });
  }, [me?.name, me?.team, me?.role, myMarkedCard, connectionStatus]);

  // Limpa marcação local quando muda a fase ou o turno
  useEffect(() => {
    setMyMarkedCard(null);
  }, [room?.phase, room?.currentTurnIndex, room?.roundNumber]);

  // Listeners de segundo plano no celular (sem nunca expulsar o jogador!)
  useEffect(() => {
    const handleResume = () => {
      if (document.visibilityState === 'hidden') return;
      if (!isOnline || !navigator.onLine) {
        setConnectionStatus('disconnected');
        return;
      }
      if (roomCodeRef.current) {
        void reconnectNow(false);
      } else {
        setConnectionStatus('connected');
      }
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

  // Mapa secreto apenas para Espião Mestre — ou para ambos os jogadores no Modo Dupla (cada um recebe só o próprio lado)
  useEffect(() => {
    const canFetchKey =
      room &&
      me &&
      room.status === 'playing' &&
      (room.settings.mode === 'duet' ? Boolean(me.duetSide) : me.role === 'spymaster');

    if (!canFetchKey) {
      setSpymasterKey(null);
      return;
    }

    let cancelled = false;
    const loadKey = async () => {
      const delays = [0, 500, 1100];
      for (let attempt = 0; attempt < delays.length; attempt++) {
        if (cancelled) return;
        if (delays[attempt] > 0) {
          await new Promise((r) => setTimeout(r, delays[attempt]));
        }
        if (cancelled) return;
        try {
          const keyMap = await roomService.getSpymasterKey(room.code, me.id);
          if (!cancelled) {
            setSpymasterKey(keyMap);
          }
          return;
        } catch {
          if (attempt === delays.length - 1 && !cancelled) {
            setToastError(t.spymasterKeyFailedNotice);
          }
        }
      }
    };

    void loadKey();

    return () => {
      cancelled = true;
    };
  }, [
    room?.code,
    room?.status,
    room?.roundNumber,
    room?.settings.mode,
    me?.id,
    me?.role,
    me?.duetSide,
    reconnectNonce,
    t.spymasterKeyFailedNotice,
  ]);

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setToastError(null);
    try {
      await fn();
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRoom = async (nickname: string, settings: RoomSettings) => {
    await runAction(async () => {
      saveNickname(nickname);
      const hostPlayer: Player = {
        id: playerId,
        name: nickname,
        team: null,
        role: null,
        isHost: true,
        joinedAt: new Date().toISOString(),
      };
      const created = await roomService.createRoom(hostPlayer, settings);
      setRoom(created);
      setRoomCodeInUrl(created.code);
    });
  };

  const handleJoinRoom = async (nickname: string, roomCode: string) => {
    await runAction(async () => {
      saveNickname(nickname);
      const joiningPlayer: Player = {
        id: playerId,
        name: nickname,
        team: null,
        role: null,
        isHost: false,
        joinedAt: new Date().toISOString(),
      };
      const joined = await roomService.joinRoom(roomCode, joiningPlayer);
      setRoom(joined);
      setRoomCodeInUrl(joined.code);
    });
  };

  const handleSelectRole = async (team: TeamId | null, role: PlayerRole | null) => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.updatePlayerRole(room.code, playerId, team, role);
      setRoom(updated);
    });
  };

  const handleUpdateSettings = async (settings: RoomSettings) => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.updateSettings(room.code, playerId, settings);
      setRoom(updated);
    });
  };

  const handleShufflePlayers = async () => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.shufflePlayers(room.code, playerId, room);
      setRoom(updated);
    });
  };

  const handleStartGame = async () => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.startGame(room.code, playerId, room.settings);
      setRoom(updated);
    });
  };

  const handleSubmitClue = async (word: string, count: ClueCount) => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.submitClue(room.code, playerId, word, count);
      setRoom(updated);
    });
  };

  const handleRevealCard = async (cardIndex: number) => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.revealCard(room.code, playerId, cardIndex);
      setRoom(updated);
    });
  };

  const handleEndTurn = async () => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.endTurn(room.code, playerId);
      setRoom(updated);
    });
  };

  const handleSubmitHiddenBet = async (cardIndices: number[]) => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.submitHiddenBet(room.code, playerId, cardIndices);
      soundEffects.betLocked();
      setRoom(updated);
    });
  };

  const handleResetScoreboard = async () => {
    if (!room) return;
    await runAction(async () => {
      const updated = await roomService.updateRoomScoreboard(room.code, playerId, {});
      setRoom(updated);
    });
  };

  const persistFinishedScoresIfNeeded = async (currentRoom: PublicRoomState) => {
    if (currentRoom.status !== 'finished' || currentRoom.settings.mode === 'duet') {
      return currentRoom;
    }
    const accumulated = mergeScoreboards(
      currentRoom.pastRoundsScores ?? {},
      calculateMatchScores(currentRoom),
    );
    return roomService.updateRoomScoreboard(currentRoom.code, playerId, accumulated);
  };

  const handleTimeoutTurn = useCallback(
    async (expectedTurnEndsAt: string) => {
      const code = roomCodeRef.current;
      if (!code) return;
      try {
        const updated = await roomService.timeoutTurn(code, expectedTurnEndsAt);
        setRoom(updated);
      } catch {
        // silencioso: outro cliente pode já ter avançado o turno
      }
    },
    [],
  );

  const handleStartNewRound = async (settings: RoomSettings, roundMode: NewRoundMode) => {
    if (!room) return;
    await runAction(async () => {
      let current = await persistFinishedScoresIfNeeded(room);
      if (roundMode === 'shuffle_teams') {
        current = await roomService.updateSettings(room.code, playerId, settings);
        current = await roomService.shufflePlayers(room.code, playerId, current);
      } else if (roundMode === 'rotate_spymasters') {
        current = await roomService.updateSettings(room.code, playerId, settings);
        current = await roomService.rotateSpymasters(room.code, playerId, current);
      }
      const started = await roomService.startGame(room.code, playerId, settings);
      setRoom(started);
    });
  };

  const handleReturnToLobby = async () => {
    if (!room) return;
    await runAction(async () => {
      await persistFinishedScoresIfNeeded(room);
      const updated = await roomService.returnToLobby(room.code, playerId);
      setSpymasterKey(null);
      setRoom(updated);
    });
  };

  const handleLeaveRoom = async () => {
    if (!room) return;
    await runAction(async () => {
      await roomService.leaveRoom(room.code, playerId);
      clearSavedRoomSession();
      setRoom(null);
      setSpymasterKey(null);
      setMyMarkedCard(null);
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
        <HomeScreen
          initialNickname={getSavedNickname() || getSavedSession()?.nickname || ''}
          initialRoomCode={initialRoomCode}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onBackToHub={onBackToHub}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      ) : room.status === 'lobby' ? (
        <LobbyScreen
          room={room}
          me={me}
          presenceMap={presenceMap}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onSelectRole={handleSelectRole}
          onUpdateSettings={handleUpdateSettings}
          onShufflePlayers={handleShufflePlayers}
          onStartGame={handleStartGame}
          onLeaveRoom={handleLeaveRoom}
        />
      ) : (
        <GameBoardScreen
          room={room}
          me={me}
          presenceMap={presenceMap}
          myMarkedCard={myMarkedCard}
          spymasterKey={spymasterKey}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          uiLanguage={uiLanguage}
          t={t}
          onChangeUILanguage={onChangeUILanguage}
          onReconnectNow={handleManualReconnect}
          onMarkCard={setMyMarkedCard}
          onSubmitClue={handleSubmitClue}
          onRevealCard={handleRevealCard}
          onEndTurn={handleEndTurn}
          onTimeoutTurn={handleTimeoutTurn}
          onSubmitHiddenBet={handleSubmitHiddenBet}
          onResetScoreboard={handleResetScoreboard}
          onStartNewRound={handleStartNewRound}
          onReturnToLobby={handleReturnToLobby}
          onSelectRole={handleSelectRole}
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </>
  );
}

export function App() {
  const isOnline = roomService.isRealtimeOnline();
  const [uiLanguage, setUiLanguage] = useState<UILanguage>(() => getSavedUILanguage());
  const t = useMemo(() => getTranslations(uiLanguage), [uiLanguage]);

  const [activeGame, setActiveGame] = useState<'hub' | GameType>('hub');
  const [pendingRoomCode, setPendingRoomCode] = useState<string | null>(() => getRoomCodeFromUrl());
  const [hubBusy, setHubBusy] = useState(false);
  const [hubToast, setHubToast] = useState<string | null>(null);
  const [hubStatus, setHubStatus] = useState<RealtimeChannelState>(() => {
    if (!isOnline) return 'disconnected';
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 'disconnected';
    return 'connected';
  });

  const handleChangeUILanguage = useCallback((lang: UILanguage) => {
    setUiLanguage(lang);
    saveUILanguage(lang);
  }, []);

  useEffect(() => {
    registerAudioUnlock();
  }, []);

  useEffect(() => {
    if (!hubToast) return;
    const timer = setTimeout(() => setHubToast(null), 4000);
    return () => clearTimeout(timer);
  }, [hubToast]);

  // Roteamento automático: detecta `?sala=CODIGO` (pelo game_type no banco) ou retoma sessão ativa
  useEffect(() => {
    const urlCode = getRoomCodeFromUrl();
    if (urlCode) {
      let cancelled = false;
      setHubBusy(true);
      void detectRoomGameType(urlCode)
        .then((gameType) => {
          if (cancelled) return;
          setPendingRoomCode(urlCode);
          setActiveGame(gameType ?? 'codigo-secreto');
        })
        .catch(() => {
          if (!cancelled) {
            setPendingRoomCode(urlCode);
            setActiveGame('codigo-secreto');
          }
        })
        .finally(() => {
          if (!cancelled) setHubBusy(false);
        });
      return () => {
        cancelled = true;
      };
    }

    // Sem ?sala= na URL: se houver sessão ativa salva, retoma o jogo mais recente
    const csSession = getSavedSession();
    const alamedaSession = getAlamedaSavedSession();
    const nebulosaSession = getNebulosaSavedSession();

    const candidates: Array<{ game: GameType; ts: number }> = [];
    if (csSession?.roomCode) {
      candidates.push({ game: 'codigo-secreto', ts: Date.parse(csSession.updatedAt || '') || 0 });
    }
    if (alamedaSession?.roomCode) {
      candidates.push({
        game: 'alameda-colonial',
        ts: Date.parse(alamedaSession.updatedAt || '') || 0,
      });
    }
    if (nebulosaSession?.roomCode) {
      candidates.push({
        game: 'estacao-nebulosa',
        ts: Date.parse(nebulosaSession.updatedAt || '') || 0,
      });
    }
    if (candidates.length > 0) {
      candidates.sort((a, b) => b.ts - a.ts);
      setActiveGame(candidates[0].game);
    }
  }, []);

  const handleHubReconnect = useCallback(async () => {
    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      setHubStatus('disconnected');
      return;
    }
    setHubStatus('connected');
  }, [isOnline]);

  const handleQuickJoinRoom = async (roomCode: string) => {
    setHubBusy(true);
    setHubToast(null);
    try {
      const gameType = await detectRoomGameType(roomCode);
      if (!gameType) {
        setHubToast(t.roomClosedNotice);
        return;
      }
      setPendingRoomCode(roomCode);
      setRoomCodeInUrl(roomCode);
      setActiveGame(gameType);
    } catch {
      setHubToast(t.roomClosedNotice);
    } finally {
      setHubBusy(false);
    }
  };

  const handleBackToHub = () => {
    setPendingRoomCode(null);
    setRoomCodeInUrl(null);
    setActiveGame('hub');
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 pt-[max(0.5rem,env(safe-area-inset-top))]">
      {hubToast && activeGame === 'hub' && (
        <div
          role="alert"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] w-[92%] max-w-md rounded-xl bg-rose-600 text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-2xl border border-rose-400 text-center"
        >
          {hubToast}
        </div>
      )}

      {activeGame === 'hub' ? (
        <GameHubScreen
          isRealtimeOnline={isOnline}
          connectionStatus={hubStatus}
          reconnecting={false}
          busy={hubBusy}
          uiLanguage={uiLanguage}
          t={t}
          onChangeUILanguage={handleChangeUILanguage}
          onReconnectNow={handleHubReconnect}
          onSelectGame={(game) => {
            setPendingRoomCode(null);
            setActiveGame(game);
          }}
          onQuickJoinRoom={handleQuickJoinRoom}
        />
      ) : activeGame === 'alameda-colonial' ? (
        <AlamedaColonialApp
          initialRoomCode={pendingRoomCode}
          uiLanguage={uiLanguage}
          t={t}
          onChangeUILanguage={handleChangeUILanguage}
          onBackToHub={handleBackToHub}
        />
      ) : activeGame === 'estacao-nebulosa' ? (
        <EstacaoNebulosaApp
          initialRoomCode={pendingRoomCode}
          uiLanguage={uiLanguage}
          t={t}
          onChangeUILanguage={handleChangeUILanguage}
          onBackToHub={handleBackToHub}
        />
      ) : (
        <CodigoSecretoApp
          initialRoomCode={pendingRoomCode}
          uiLanguage={uiLanguage}
          t={t}
          onChangeUILanguage={handleChangeUILanguage}
          onBackToHub={handleBackToHub}
        />
      )}
    </div>
  );
}

export default App;
