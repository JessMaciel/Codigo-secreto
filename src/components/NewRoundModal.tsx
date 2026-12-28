import { useState } from 'react';
import { RefreshCw, Repeat, Shuffle, Users, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { NewRoundMode, RoomSettings, TimerPreset } from '../types/game';

interface NewRoundModalProps {
  open: boolean;
  currentSettings: RoomSettings;
  busy: boolean;
  t: Translations;
  onClose: () => void;
  onStartDirect: (settings: RoomSettings, roundMode: NewRoundMode) => Promise<void>;
  onReturnToLobby: () => Promise<void>;
}

const TIMER_OPTIONS: TimerPreset[] = ['off', 'fast', 'normal'];

export function NewRoundModal({
  open,
  currentSettings,
  busy,
  t,
  onClose,
  onStartDirect,
  onReturnToLobby,
}: NewRoundModalProps) {
  const [settings, setSettings] = useState<RoomSettings>(currentSettings);
  const [roundMode, setRoundMode] = useState<NewRoundMode>('same_teams');
  const isDuet = settings.mode === 'duet';

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-100">
            <RefreshCw className="w-4 h-4 text-amber-400" />
            <span>{t.newRound}</span>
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

        <div className="overflow-y-auto p-4 space-y-3.5">
          {isDuet ? (
            <>
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/45 p-3 space-y-1">
                <div className="text-sm font-bold text-emerald-200">{t.duetNewRoundSamePair}</div>
                <p className="text-xs text-emerald-100/80">{t.duetNewRoundSamePairDesc}</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.duetTurnsLabel}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {([9, 11] as const).map((turns) => (
                    <button
                      key={turns}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, duetMaxTurns: turns }))}
                      className={`rounded-lg border py-2 text-xs font-bold ${
                        (settings.duetMaxTurns ?? 9) === turns
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      {turns === 9 ? t.duetTurns9 : t.duetTurns11}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
          {/* 3 opções de formação de equipes/papéis */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setRoundMode('same_teams')}
              className={`w-full rounded-xl border p-2.5 text-left transition flex items-start gap-2.5 ${
                roundMode === 'same_teams'
                  ? 'bg-amber-500/15 border-amber-400 text-white'
                  : 'bg-slate-950/60 border-slate-800 text-slate-300'
              }`}
            >
              <RefreshCw className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs sm:text-sm font-bold">{t.newRoundSameTeams}</div>
                <div className="text-[11px] text-slate-400">{t.newRoundSameTeamsDesc}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoundMode('rotate_spymasters')}
              className={`w-full rounded-xl border p-2.5 text-left transition flex items-start gap-2.5 ${
                roundMode === 'rotate_spymasters'
                  ? 'bg-amber-500/15 border-amber-400 text-white'
                  : 'bg-slate-950/60 border-slate-800 text-slate-300'
              }`}
            >
              <Repeat className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs sm:text-sm font-bold">{t.newRoundRotateSpy}</div>
                <div className="text-[11px] text-slate-400">{t.newRoundRotateSpyDesc}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoundMode('shuffle_teams')}
              className={`w-full rounded-xl border p-2.5 text-left transition flex items-start gap-2.5 ${
                roundMode === 'shuffle_teams'
                  ? 'bg-amber-500/15 border-amber-400 text-white'
                  : 'bg-slate-950/60 border-slate-800 text-slate-300'
              }`}
            >
              <Shuffle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs sm:text-sm font-bold">{t.newRoundShuffleTeams}</div>
                <div className="text-[11px] text-slate-400">{t.newRoundShuffleTeamsDesc}</div>
              </div>
            </button>
          </div>

          {/* Modo 2 ou 3 equipes */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.gameMode}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, mode: '2teams' }))}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  settings.mode === '2teams'
                    ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300'
                }`}
              >
                <div className="font-bold text-xs sm:text-sm">{t.twoTeams}</div>
                <div className="text-[10px] opacity-80">5×5 • 25</div>
              </button>
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, mode: '3teams' }))}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  settings.mode === '3teams'
                    ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300'
                }`}
              >
                <div className="font-bold text-xs sm:text-sm">{t.threeTeams}</div>
                <div className="text-[10px] opacity-80">6×6 • 36</div>
              </button>
            </div>
          </div>
            </>
          )}

          {/* Timer por turno */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.timerLabel}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {TIMER_OPTIONS.map((preset) => {
                const active = (settings.timerPreset ?? 'normal') === preset;
                const label =
                  preset === 'off' ? t.timerOff : preset === 'fast' ? t.timerFast : t.timerNormal;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, timerPreset: preset }))}
                    className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {settings.mode === '3teams' && (
            <div className="space-y-2 rounded-xl bg-slate-950/60 border border-slate-800 p-3">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.symmetric3Teams}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, symmetric3Teams: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-amber-500 rounded"
                />
                <span className="text-xs text-slate-200">
                  <strong>{t.symmetricMode}</strong>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.suddenDeath3Teams}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, suddenDeath3Teams: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-amber-500 rounded"
                />
                <span className="text-xs text-slate-200">
                  <strong>{t.suddenDeath}</strong>
                </span>
              </label>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onStartDirect(settings, roundMode)}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold py-3 text-sm transition"
            >
              <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
              <span>{t.startNewBoardNow}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void onReturnToLobby()}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 font-semibold py-2.5 text-sm transition"
            >
              <Users className="w-4 h-4" />
              <span>{t.backToLobby}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
