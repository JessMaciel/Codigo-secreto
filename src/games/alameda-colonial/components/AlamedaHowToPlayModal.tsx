import { useState } from 'react';
import { BookOpen, Compass, Dices, Landmark, Trophy, X } from 'lucide-react';
import { ALL_BUILDING_TYPES } from '../game/engine';
import { BUILDING_VISUALS } from '../game/theme';
import type { AlamedaTranslations } from '../i18n/translations';

interface AlamedaHowToPlayModalProps {
  open: boolean;
  t: AlamedaTranslations;
  onClose: () => void;
}

type TabKey = 'goal' | 'buildings' | 'dice' | 'scoring';

export function AlamedaHowToPlayModal({ open, t, onClose }: AlamedaHowToPlayModalProps) {
  const [tab, setTab] = useState<TabKey>('goal');
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 font-black text-sm text-emerald-300">
            <BookOpen className="w-4 h-4" />
            <span>{t.howToPlay} — {t.title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Abas */}
        <div className="grid grid-cols-4 gap-1 p-2 bg-slate-950/70 border-b border-slate-800 text-[10px] sm:text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('goal')}
            className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 px-1 transition ${
              tab === 'goal' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="truncate">{t.htpTabGoal}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('buildings')}
            className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 px-1 transition ${
              tab === 'buildings' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span className="truncate">{t.htpTabBuildings}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('dice')}
            className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 px-1 transition ${
              tab === 'dice' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Dices className="w-3.5 h-3.5" />
            <span className="truncate">{t.htpTabDice}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('scoring')}
            className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 px-1 transition ${
              tab === 'scoring' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span className="truncate">{t.htpTabScoring}</span>
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {tab === 'goal' && (
            <>
              <p>{t.htpGoalP1}</p>
              <p>{t.htpGoalP2}</p>
              <p className="rounded-xl bg-emerald-950/50 border border-emerald-500/30 p-3 text-emerald-100">
                {t.htpGoalP3}
              </p>
            </>
          )}

          {tab === 'buildings' && (
            <div className="space-y-2">
              {ALL_BUILDING_TYPES.map((b) => {
                const vis = BUILDING_VISUALS[b];
                const info = t.buildings[b];
                return (
                  <div
                    key={b}
                    className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${vis.bg} ${vis.border}`}
                  >
                    <span className="text-lg leading-none mt-0.5">{vis.symbol}</span>
                    <div>
                      <div className={`font-black text-xs ${vis.text}`}>{info.name}</div>
                      <div className="text-[11px] text-slate-200/90">{info.effect}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'dice' && (
            <div className="space-y-2">
              <p>{t.htpDiceP1}</p>
              <p>{t.htpDiceP2}</p>
              <p>{t.htpDiceP3}</p>
              <p>{t.htpDiceP4}</p>
              <div className="rounded-xl bg-amber-950/40 border border-amber-500/40 p-2.5 space-y-1 text-amber-100 text-xs">
                <p>{t.htpDiceAdjust}</p>
                <p>{t.htpDiceCoins}</p>
              </div>
            </div>
          )}

          {tab === 'scoring' && (
            <div className="space-y-2.5">
              <p>{t.htpScoreP1}</p>
              <p>{t.htpScoreP2}</p>
              <p className="rounded-xl bg-sky-950/40 border border-sky-500/40 p-2.5 text-sky-100 text-xs">
                {t.htpScoreP3}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
