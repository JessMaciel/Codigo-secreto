import { useState } from 'react';
import { BookOpen, Clock, Eye, Handshake, ShieldAlert, Skull, UserCheck, Users, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface HowToPlayModalProps {
  open: boolean;
  t: Translations;
  onClose: () => void;
}

type GuideTab = 'summary' | 'teams' | 'duet' | 'rules';

export function HowToPlayModal({ open, t, onClose }: HowToPlayModalProps) {
  const [tab, setTab] = useState<GuideTab>('summary');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-100">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>{t.howToPlay}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 abas curtas */}
        <div className="grid grid-cols-4 gap-1 p-2 bg-slate-950/70 border-b border-slate-800 text-[11px] font-bold">
          {(
            [
              ['summary', t.htpTabSummary],
              ['teams', t.htpTabTeams],
              ['duet', t.htpTabDuet],
              ['rules', t.htpTabRules],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg py-1.5 px-1 text-center transition leading-tight ${
                tab === id
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Conteúdo da aba */}
        <div className="overflow-y-auto p-4 space-y-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {tab === 'summary' && (
            <>
              <p className="text-slate-200">{t.htpSummaryP1}</p>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 flex items-start gap-2.5">
                <Eye className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-200">{t.htpSummarySpy}</p>
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-200">{t.htpSummaryOp}</p>
              </div>
            </>
          )}

          {tab === 'teams' && (
            <>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 flex items-start gap-2.5">
                <Users className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-200">{t.htpTeamsP1}</p>
              </div>
              <p className="text-xs text-slate-300">{t.htpTeamsP2}</p>
              <div className="rounded-xl bg-violet-950/40 border border-violet-500/40 p-3 text-xs text-violet-100">
                {t.htpTeamsP3}
              </div>
            </>
          )}

          {tab === 'duet' && (
            <>
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 p-3 flex items-start gap-2.5">
                <Handshake className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-xs text-emerald-100">{t.htpDuetP1}</p>
              </div>
              <p className="text-xs text-slate-200">{t.htpDuetP2}</p>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-xs text-slate-300">
                {t.htpDuetP3}
              </div>
            </>
          )}

          {tab === 'rules' && (
            <ul className="space-y-2 text-xs">
              <li className="rounded-xl bg-emerald-950/35 border border-emerald-500/35 p-2.5 text-emerald-100">
                {t.htpRulesHit}
              </li>
              <li className="rounded-xl bg-amber-950/35 border border-amber-400/35 p-2.5 text-amber-100">
                {t.htpRulesNeutral}
              </li>
              <li className="rounded-xl bg-sky-950/35 border border-sky-500/35 p-2.5 text-sky-100 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{t.htpRulesRival}</span>
              </li>
              <li className="rounded-xl bg-zinc-950 border border-red-500/50 p-2.5 text-red-200 flex items-start gap-2">
                <Skull className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{t.htpRulesAssassin}</span>
              </li>
              <li className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 text-slate-200 flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{t.htpRulesTimer}</span>
              </li>
            </ul>
          )}
        </div>

        <div className="p-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-2.5 text-sm transition"
          >
            {t.gotIt}
          </button>
        </div>
      </div>
    </div>
  );
}
