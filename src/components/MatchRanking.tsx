import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, RotateCcw, Trophy, UserCheck } from 'lucide-react';
import { calculateMatchScores, mergeScoreboards } from '../game/engine';
import { ROLE_VISUALS } from '../game/theme';
import type { Translations } from '../i18n/translations';
import type { PlayerScoreEntry, PublicRoomState } from '../types/game';
import { RoleIcon } from './RoleIcon';

interface MatchRankingProps {
  room: PublicRoomState;
  currentPlayerId: string;
  isHost: boolean;
  busy: boolean;
  t: Translations;
  onResetScoreboard: () => Promise<void>;
}

type RankingTab = 'total' | 'spymaster' | 'operative';
type RankingScope = 'match' | 'room';

export function MatchRanking({
  room,
  currentPlayerId,
  isHost,
  busy,
  t,
  onResetScoreboard,
}: MatchRankingProps) {
  const [tab, setTab] = useState<RankingTab>('total');
  const [scope, setScope] = useState<RankingScope>('match');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const matchScores = useMemo(() => calculateMatchScores(room), [room]);
  const roomScores = useMemo(
    () => mergeScoreboards(room.pastRoundsScores ?? {}, matchScores),
    [room.pastRoundsScores, matchScores],
  );

  const activeMap = scope === 'match' ? matchScores : roomScores;

  const sortedEntries: PlayerScoreEntry[] = useMemo(() => {
    const list = Object.values(activeMap);
    return list.sort((a, b) => {
      const valA =
        tab === 'total'
          ? a.totalPoints
          : tab === 'spymaster'
            ? a.spymasterPoints
            : a.operativePoints;
      const valB =
        tab === 'total'
          ? b.totalPoints
          : tab === 'spymaster'
            ? b.spymasterPoints
            : b.operativePoints;
      if (valB !== valA) return valB - valA;
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return a.playerName.localeCompare(b.playerName);
    });
  }, [activeMap, tab]);

  const getDisplayedPoints = (entry: PlayerScoreEntry) =>
    tab === 'total'
      ? entry.totalPoints
      : tab === 'spymaster'
        ? entry.spymasterPoints
        : entry.operativePoints;

  const getBreakdownItems = (entry: PlayerScoreEntry): string[] => {
    const b = entry.breakdown;
    const items: string[] = [];
    if (b.ownHits > 0) items.push(t.scoreOwnHits(b.ownHits));
    if (b.spyClueHits > 0) items.push(t.scoreSpyHits(b.spyClueHits));
    if (b.hiddenBetHits > 0) items.push(t.scoreBetHits(b.hiddenBetHits));
    if (b.spyDecoyPoints > 0) items.push(t.scoreSpyDecoys(b.spyDecoyPoints));
    if (b.assassinOperative > 0) items.push(t.scoreAssassinOp(b.assassinOperative));
    if (b.assassinSpy > 0) items.push(t.scoreAssassinSpy(b.assassinSpy));
    if (b.victoryBonus > 0) items.push(t.scoreVictoryBonus);
    return items;
  };

  return (
    <section className="mx-1 rounded-2xl bg-slate-900/95 border border-slate-700/80 p-3 space-y-2.5 shadow-xl">
      {/* Cabeçalho + alternador Esta partida / Placar da sala */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-black text-xs sm:text-sm text-amber-300 uppercase tracking-wider">
          <Trophy className="w-4 h-4 shrink-0" />
          <span>{t.rankingTitle}</span>
        </div>

        <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => {
              setScope('match');
              setConfirmReset(false);
            }}
            className={`rounded-md px-2 py-1 transition ${
              scope === 'match' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.thisMatch}
          </button>
          <button
            type="button"
            onClick={() => setScope('room')}
            className={`rounded-md px-2 py-1 transition ${
              scope === 'room' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.roomScoreboard}
          </button>
        </div>
      </div>

      {/* 3 Abas: Geral / Espião / Operativo */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab('total')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            tab === 'total' ? 'bg-slate-800 text-amber-300 shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>{t.tabGeneral}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('spymaster')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            tab === 'spymaster' ? 'bg-slate-800 text-amber-300 shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{t.tabSpymaster}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('operative')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            tab === 'operative' ? 'bg-slate-800 text-amber-300 shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>{t.tabOperative}</span>
        </button>
      </div>

      {/* Lista de jogadores */}
      <ul className="space-y-1.5">
        {sortedEntries.map((entry, idx) => {
          const pts = getDisplayedPoints(entry);
          const isMe = entry.playerId === currentPlayerId;
          const isExpanded = expandedId === entry.playerId;
          const breakdownItems = getBreakdownItems(entry);
          const teamVisual = entry.lastTeam ? ROLE_VISUALS[entry.lastTeam] : null;

          return (
            <li
              key={entry.playerId}
              className={`rounded-xl border transition ${
                isMe
                  ? 'bg-amber-500/10 border-amber-400/50'
                  : 'bg-slate-950/60 border-slate-800/80'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : entry.playerId)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-black shrink-0 ${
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

                  {entry.lastTeam && teamVisual && (
                    <span
                      className={`inline-flex items-center justify-center w-4 h-4 rounded ${teamVisual.badgeBg} ${teamVisual.badgeText} shrink-0`}
                    >
                      <RoleIcon role={entry.lastTeam} className="w-2.5 h-2.5" />
                    </span>
                  )}

                  <span className="text-xs sm:text-sm font-bold text-white truncate">
                    {entry.playerName}{' '}
                    {isMe && <span className="text-amber-300 font-semibold">{t.youTag}</span>}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-sm font-black tabular-nums ${
                      pts > 0 ? 'text-emerald-300' : pts < 0 ? 'text-rose-400' : 'text-slate-300'
                    }`}
                  >
                    {pts > 0 ? `+${pts}` : pts} {t.ptsShort}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-3 pb-2.5 pt-0.5 border-t border-slate-800/70 text-[11px] text-slate-300 space-y-1">
                  {breakdownItems.length === 0 ? (
                    <p className="text-slate-500 italic">{t.noScoreDetails}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {breakdownItems.map((item, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-slate-900 border border-slate-700/80 px-2 py-0.5 text-[10px] font-semibold text-slate-200"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Botão discreto para o anfitrião zerar placar acumulado */}
      {scope === 'room' && isHost && (
        <div className="flex justify-end pt-1">
          {confirmReset ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-300">{t.resetScoreboardConfirm}</span>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-slate-800 px-2 py-1 text-slate-300 font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await onResetScoreboard();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1 text-white font-bold"
              >
                {t.resetScoreboard}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-300 transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t.resetScoreboard}</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
