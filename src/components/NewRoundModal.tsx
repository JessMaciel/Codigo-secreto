import { useState } from 'react';
import { RefreshCw, Shuffle, Users, X } from 'lucide-react';
import { WORD_LANGUAGE_OPTIONS } from '../data/wordBanks';
import type { RoomSettings } from '../types/game';

interface NewRoundModalProps {
  open: boolean;
  currentSettings: RoomSettings;
  busy: boolean;
  onClose: () => void;
  onStartDirect: (settings: RoomSettings, shuffleTeams: boolean) => Promise<void>;
  onReturnToLobby: () => Promise<void>;
}

export function NewRoundModal({
  open,
  currentSettings,
  busy,
  onClose,
  onStartDirect,
  onReturnToLobby,
}: NewRoundModalProps) {
  const [settings, setSettings] = useState<RoomSettings>(currentSettings);
  const [shuffleTeams, setShuffleTeams] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-100">
            <RefreshCw className="w-4 h-4 text-amber-400" />
            <span>Nova Partida</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-xs text-slate-300">
            Todos os jogadores continuam na mesma sala. Você pode iniciar um novo tabuleiro imediatamente ou voltar ao lobby para trocar papéis.
          </p>

          {/* Modo de jogo */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Modo de Jogo
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, mode: '2teams' }))}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  settings.mode === '2teams'
                    ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300'
                }`}
              >
                <div className="font-bold text-sm">2 Equipes</div>
                <div className="text-[11px] opacity-80">5×5 • 25 palavras</div>
              </button>
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, mode: '3teams' }))}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  settings.mode === '3teams'
                    ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300'
                }`}
              >
                <div className="font-bold text-sm">3 Equipes</div>
                <div className="text-[11px] opacity-80">6×6 • 36 palavras</div>
              </button>
            </div>
          </div>

          {/* Idioma das palavras */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Idioma das Palavras
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {WORD_LANGUAGE_OPTIONS.map((opt) => {
                const active = (settings.wordLanguage ?? 'pt') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, wordLanguage: opt.id }))}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 px-2 text-xs font-bold transition ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span>{opt.flag}</span>
                    <span>{opt.label}</span>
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
                  <strong>Modo simétrico</strong> (9/9/9 + 8 neutras + 1 assassino)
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
                  <strong>Morte súbita no assassino</strong> (encerra a partida imediatamente)
                </span>
              </label>
            </div>
          )}

          {/* Embaralhar equipes */}
          <label className="flex items-center gap-2.5 rounded-xl bg-slate-950/60 border border-slate-800 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={shuffleTeams}
              onChange={(e) => setShuffleTeams(e.target.checked)}
              className="h-4 w-4 accent-amber-500 rounded"
            />
            <Shuffle className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs text-slate-200">
              Embaralhar equipes e sortear novos Espiões Mestres automaticamente
            </span>
          </label>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onStartDirect(settings, shuffleTeams)}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold py-3 text-sm transition"
            >
              <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
              <span>Sortear Novo Tabuleiro Agora</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void onReturnToLobby()}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 font-semibold py-2.5 text-sm transition"
            >
              <Users className="w-4 h-4" />
              <span>Voltar ao Lobby (Escolher Equipes)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
