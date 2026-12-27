import { History, X } from 'lucide-react';
import { ROLE_VISUALS } from '../game/theme';
import type { Translations } from '../i18n/translations';
import type { CardRole, Clue } from '../types/game';
import { RoleIcon } from './RoleIcon';

interface ClueHistoryModalProps {
  open: boolean;
  clues: Clue[];
  is3Teams: boolean;
  t: Translations;
  onClose: () => void;
}

export function ClueHistoryModal({ open, clues, is3Teams, t, onClose }: ClueHistoryModalProps) {
  if (!open) return null;

  const legendRoles: CardRole[] = is3Teams
    ? ['red', 'blue', 'green', 'neutral', 'assassin']
    : ['red', 'blue', 'neutral', 'assassin'];

  const roleLabel = (role: CardRole) => {
    switch (role) {
      case 'red':
        return t.teamRed;
      case 'blue':
        return t.teamBlue;
      case 'green':
        return t.teamGreen;
      case 'neutral':
        return t.neutral;
      case 'assassin':
        return t.assassin;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[82vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-100">
            <History className="w-4 h-4 text-amber-400" />
            <span>{t.clueHistoryTitle}</span>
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

        <div className="overflow-y-auto p-4 space-y-4">
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              {t.accessibilityLegend}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {legendRoles.map((role) => {
                const v = ROLE_VISUALS[role];
                return (
                  <span
                    key={role}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold border ${v.badgeBg} ${v.badgeText} ${v.badgeBorder}`}
                  >
                    <RoleIcon role={role} className="w-3 h-3" />
                    <span>{roleLabel(role)}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              {t.cluesInMatch(clues.length)}
            </p>
            {clues.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6 bg-slate-950/40 rounded-xl border border-slate-800/60">
                {t.noCluesYet}
              </p>
            ) : (
              <ul className="space-y-2">
                {clues.map((clue, idx) => {
                  const v = ROLE_VISUALS[clue.team];
                  return (
                    <li
                      key={clue.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${v.bannerBg} ${v.bannerBorder}`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-slate-300">
                          <RoleIcon role={clue.team} className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-semibold">{t.teamPrefix(roleLabel(clue.team))}</span>
                          <span className="text-slate-400">• {clue.givenBy}</span>
                        </div>
                        <p className="text-base font-extrabold tracking-wide text-white truncate mt-0.5">
                          {clue.word}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center justify-center min-w-[34px] h-8 px-2 rounded-lg font-black text-base ${v.badgeBg} ${v.badgeText}`}
                        >
                          {clue.count === null ? '∞' : clue.count}
                        </span>
                        <span className="text-[10px] text-slate-400">#{clues.length - idx}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
