import { useState } from 'react';
import { BookOpen, Layers, Rocket, Sparkles, X } from 'lucide-react';
import { ACTION_ORDER } from '../game/engine';
import type { NebulosaTranslations } from '../i18n/translations';

interface NebulosaHowToPlayModalProps {
  open: boolean;
  nt: NebulosaTranslations;
  onClose: () => void;
}

type TabKey = 'basics' | 'actions' | 'cards';

export function NebulosaHowToPlayModal({ open, nt, onClose }: NebulosaHowToPlayModalProps) {
  const [tab, setTab] = useState<TabKey>('basics');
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
          <div className="flex items-center gap-2 font-black text-sm text-sky-300">
            <BookOpen className="w-4 h-4" />
            <span>{nt.howToPlay} — {nt.title}</span>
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

        {/* 3 Abas curtas */}
        <div className="grid grid-cols-3 gap-1 p-2 bg-slate-950/70 border-b border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('basics')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
              tab === 'basics' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{nt.htpTabBasics}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('actions')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
              tab === 'actions' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{nt.htpTabActions}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('cards')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
              tab === 'cards' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{nt.htpTabCards}</span>
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {tab === 'basics' && (
            <>
              <p>{nt.htpBasicsP1}</p>
              <p>{nt.htpBasicsP2}</p>
              <p className="rounded-xl bg-sky-950/50 border border-sky-500/30 p-3 text-sky-100">
                {nt.htpBasicsP3}
              </p>
            </>
          )}

          {tab === 'actions' && (
            <div className="space-y-2">
              {ACTION_ORDER.map((a, idx) => {
                const info = nt.actions[a];
                return (
                  <div
                    key={a}
                    className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 space-y-0.5"
                  >
                    <div className="font-black text-sky-300 text-xs">
                      {idx + 1}. {info.name}
                    </div>
                    <div className="text-[11px] text-slate-300">{info.normal}</div>
                    <div className="text-[11px] font-bold text-amber-300">{info.bonus}</div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'cards' && (
            <div className="space-y-2">
              <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/50 p-3 text-emerald-100 text-xs">
                {nt.htpCardsGreen}
              </div>
              <div className="rounded-xl bg-purple-950/60 border border-purple-500/50 p-3 text-purple-100 text-xs">
                {nt.htpCardsPurple}
              </div>
              <div className="rounded-xl bg-amber-950/60 border border-amber-400/50 p-3 text-amber-100 text-xs">
                {nt.htpCardsGold}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
