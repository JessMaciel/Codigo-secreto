import { useEffect, useMemo, useState } from 'react';
import { GameBoardScreen } from './components/GameBoardScreen';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { roomService } from './services/roomService';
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
  getOrCreatePlayerId,
  getRoomCodeFromUrl,
  getSavedNickname,
  saveNickname,
  setRoomCodeInUrl,
} from './utils/playerIdentity';

export function App() {
  const isOnline = roomService.isRealtimeOnline();
  const playerId = useMemo(() => getOrCreatePlayerId(!isOnline), [isOnline]);
  const initialRoomCode = useMemo(() => getRoomCodeFromUrl(), []);

  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [spymasterKey, setSpymasterKey] = useState<CardRole[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [toastError, setToastError] = useState<string | null>(null);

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

  // Assina atualizações em tempo real da sala atual
  useEffect(() => {
    if (!room?.code) return;
    const unsubscribe = roomService.subscribeRoom(room.code, (updated) => {
      setRoom(updated);
    });
    return unsubscribe;
  }, [room?.code]);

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
  }, [room?.code, room?.status, room?.roundNumber, me?.id, me?.role]);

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
        // Primeiro garante que o modo esteja atualizado antes de embaralhar para 2 ou 3 equipes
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
          initialNickname={getSavedNickname()}
          initialRoomCode={initialRoomCode}
          isRealtimeOnline={isOnline}
          busy={busy}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      ) : room.status === 'lobby' ? (
        <LobbyScreen
          room={room}
          me={me}
          busy={busy}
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
          busy={busy}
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
