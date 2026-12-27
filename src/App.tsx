import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBoardScreen } from './components/GameBoardScreen';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { roomService, type RealtimeChannelState } from './services/roomService';
import type {
  CardRole,
  ClueCount,
  Player,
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

export function App() {
  const isOnline = roomService.isRealtimeOnline();
  const playerId = useMemo(() => getOrCreatePlayerId(!isOnline), [isOnline]);
  const initialRoomCode = useMemo(() => getRoomCodeFromUrl(), []);

  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [spymasterKey, setSpymasterKey] = useState<CardRole[] | null>(null);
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

  const me: Player | null = useMemo(() => {
    if (!room) return null;
    return room.players.find((p) => p.id === playerId) ?? null;
  }, [room, playerId]);

  const showError = (err: unknown) => {
    const message = err instanceof Error ? err.message : 'Ocorreu um erro inesperado.';
    setToastError(message);
  };

  // Auto-oculta toast de erro após 4s
  useEffect(() => {
    if (!toastError) return;
    const timer = setTimeout(() => setToastError(null), 4000);
    return () => clearTimeout(timer);
  }, [toastError]);

  // Persiste a sessão completa do jogador no localStorage sempre que mudar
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

  // Reentrada automática na última sala salva caso o navegador do celular recarregue a página
  useEffect(() => {
    const saved = getSavedSession();
    if (!saved?.roomCode || !saved.nickname) return;

    // Se o usuário abriu um link ?sala=OUTRA diferente da última sala, respeita o convite novo
    if (initialRoomCode && initialRoomCode !== saved.roomCode) {
      return;
    }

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
        // Silencioso: se falhar na inicialização, usuário permanece na tela inicial
      })
      .finally(() => {
        if (!cancelled) setReconnecting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialRoomCode, playerId]);

  // Reconecta o canal Realtime e busca o estado mais recente da sala
  const reconnectNow = useCallback(async () => {
    if (!isOnline) {
      setConnectionStatus('disconnected');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setConnectionStatus('disconnected');
      return;
    }

    setReconnecting(true);
    setConnectionStatus('reconnecting');

    try {
      const activeCode = roomCodeRef.current;
      if (activeCode) {
        const latest = await roomService.getRoom(activeCode);
        if (latest) {
          setRoom(latest);
        }
        // Força recriação do canal Realtime da sala
        setReconnectNonce((n) => n + 1);
      } else {
        setConnectionStatus('connected');
      }
    } catch {
      setConnectionStatus('disconnected');
    } finally {
      setReconnecting(false);
    }
  }, [isOnline]);

  // Assina atualizações em tempo real da sala atual e monitora estado do canal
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
      (updated) => {
        setRoom(updated);
      },
      (status) => {
        setConnectionStatus(status);
      },
    );

    return unsubscribe;
  }, [room?.code, isOnline, reconnectNonce]);

  // Listeners para celular: visibilitychange, window.focus e online/offline
  // Nunca remove o jogador ao ir para segundo plano; apenas reconecta ao voltar!
  useEffect(() => {
    const handleResume = () => {
      if (document.visibilityState === 'hidden') return;
      if (!isOnline) {
        setConnectionStatus('disconnected');
        return;
      }
      if (!navigator.onLine) {
        setConnectionStatus('disconnected');
        return;
      }
      if (roomCodeRef.current) {
        void reconnectNow();
      } else {
        setConnectionStatus('connected');
      }
    };

    const handleOffline = () => {
      setConnectionStatus('disconnected');
    };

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

  // Busca o mapa secreto SOMENTE quando o jogador atual é Espião Mestre e a partida está ativa.
  // Para Operativos, garante que spymasterKey fique sempre null!
  useEffect(() => {
    if (!room || !me) {
      setSpymasterKey(null);
      return;
    }

    if (room.status !== 'playing' || me.role !== 'spymaster') {
      setSpymasterKey(null);
      return;
    }

    let cancelled = false;
    void roomService.getSpymasterKey(room.code, me.id).then((keyMap) => {
      if (!cancelled) {
        setSpymasterKey(keyMap);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [room?.code, room?.status, room?.roundNumber, me?.id, me?.role, reconnectNonce]);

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

  const handleStartNewRound = async (settings: RoomSettings, shuffleTeams: boolean) => {
    if (!room) return;
    await runAction(async () => {
      let current = room;
      if (shuffleTeams) {
        current = await roomService.updateSettings(room.code, playerId, settings);
        current = await roomService.shufflePlayers(room.code, playerId, current);
      }
      const started = await roomService.startGame(room.code, playerId, settings);
      setRoom(started);
    });
  };

  const handleReturnToLobby = async () => {
    if (!room) return;
    await runAction(async () => {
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
      setRoomCodeInUrl(null);
    });
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      {/* Toast de erro */}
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
          onReconnectNow={reconnectNow}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      ) : room.status === 'lobby' ? (
        <LobbyScreen
          room={room}
          me={me}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          onReconnectNow={reconnectNow}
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
          spymasterKey={spymasterKey}
          isRealtimeOnline={isOnline}
          connectionStatus={connectionStatus}
          reconnecting={reconnecting}
          busy={busy}
          onReconnectNow={reconnectNow}
          onSubmitClue={handleSubmitClue}
          onRevealCard={handleRevealCard}
          onEndTurn={handleEndTurn}
          onStartNewRound={handleStartNewRound}
          onReturnToLobby={handleReturnToLobby}
          onSelectRole={handleSelectRole}
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </div>
  );
}

export default App;
