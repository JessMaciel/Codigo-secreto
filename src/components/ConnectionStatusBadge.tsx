import { useState } from 'react';
import { RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import type { RealtimeChannelState } from '../services/roomService';

interface ConnectionStatusBadgeProps {
  status: RealtimeChannelState;
  isOnlineMode: boolean;
  reconnecting?: boolean;
  onReconnectNow: () => Promise<void>;
}

const STATUS_META: Record<
  RealtimeChannelState,
  { label: string; dotClass: string; pillClass: string }
> = {
  connected: {
    label: 'Conectado',
    dotClass: 'bg-emerald-400',
    pillClass: 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200',
  },
  reconnecting: {
    label: 'Reconectando...',
    dotClass: 'bg-amber-400 animate-pulse',
    pillClass: 'bg-amber-950/70 border-amber-500/40 text-amber-200',
  },
  disconnected: {
    label: 'Desconectado',
    dotClass: 'bg-rose-500',
    pillClass: 'bg-rose-950/70 border-rose-500/40 text-rose-200',
  },
};

export function ConnectionStatusBadge({
  status,
  isOnlineMode,
  reconnecting = false,
  onReconnectNow,
}: ConnectionStatusBadgeProps) {
  const [open, setOpen] = useState(false);
  const meta = STATUS_META[status];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition hover:brightness-110 ${meta.pillClass}`}
        title="Ver detalhes da conexão"
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} />
        <span>{meta.label}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-3"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <div className="flex items-center gap-2 font-bold text-slate-100 text-sm">
                {status === 'disconnected' ? (
                  <WifiOff className="w-4 h-4 text-rose-400" />
                ) : (
                  <Wifi className="w-4 h-4 text-emerald-400" />
                )}
                <span>Status da Conexão</span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2.5">
                <span className="text-slate-400 font-semibold">Estado atual</span>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-bold ${meta.pillClass}`}>
                  <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </span>
              </div>

              {isOnlineMode ? (
                <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/35 p-3 text-emerald-200 space-y-1">
                  <p className="font-bold">Modo Online (Supabase Realtime)</p>
                  <p className="text-emerald-200/80">
                    Sua sessão fica salva automaticamente. Se você sair para o WhatsApp e voltar, o jogo reconecta sem perder sua equipe ou papel.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-rose-950/40 border border-rose-500/40 p-3 text-rose-200 space-y-2">
                  <p className="font-bold">Modo Demo Local (sem servidor online)</p>
                  <p className="text-rose-200/85">
                    As variáveis de ambiente do Supabase não foram encontradas nesta hospedagem. Outros celulares não conseguirão entrar nas suas salas até configurá-las:
                  </p>
                  <ul className="rounded-lg bg-slate-950/90 border border-slate-800 p-2 font-mono text-[11px] text-amber-300 space-y-1">
                    <li>VITE_SUPABASE_URL</li>
                    <li>VITE_SUPABASE_ANON_KEY</li>
                  </ul>
                </div>
              )}

              <button
                type="button"
                disabled={reconnecting}
                onClick={async () => {
                  await onReconnectNow();
                  setOpen(false);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black py-2.5 text-sm transition"
              >
                <RefreshCw className={`w-4 h-4 ${reconnecting ? 'animate-spin' : ''}`} />
                <span>{reconnecting ? 'Reconectando...' : 'Reconectar agora'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
