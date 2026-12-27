import { useState } from 'react';
import { AlertTriangle, Check, Share2, X } from 'lucide-react';
import { buildShareableRoomUrl } from '../utils/playerIdentity';

interface InviteButtonProps {
  roomCode: string;
  isOnlineMode: boolean;
  compact?: boolean;
  className?: string;
}

export function InviteButton({
  roomCode,
  isOnlineMode,
  compact = false,
  className = '',
}: InviteButtonProps) {
  const [copied, setCopied] = useState(false);
  const [demoWarningOpen, setDemoWarningOpen] = useState(false);

  const shareUrl = buildShareableRoomUrl(roomCode);
  const shareText = `Vem jogar Código Secreto comigo! Entre direto pelo link ou use o código ${roomCode}:`;

  const handleInvite = async () => {
    if (!isOnlineMode) {
      setDemoWarningOpen(true);
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Código Secreto — Sala ${roomCode}`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        // Se o usuário cancelou o menu nativo, não faz fallback para evitar toast falso
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // fallback silencioso
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInvite()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 font-bold text-amber-300 transition ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2.5 text-xs sm:text-sm'
        } ${className}`}
        title="Convidar amigos por link"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        ) : (
          <Share2 className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{copied ? 'Link Copiado!' : compact ? 'Convidar' : 'Convidar Amigos'}</span>
      </button>

      {demoWarningOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-3"
          onClick={() => setDemoWarningOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/50 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <div className="flex items-center gap-2 font-bold text-amber-300 text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Modo Demo Local Ativo</span>
              </div>
              <button
                type="button"
                onClick={() => setDemoWarningOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs text-slate-200">
              <p>
                Você está no <strong>Modo Demo Local</strong>. Salas criadas aqui só funcionam dentro deste mesmo navegador.
              </p>
              <p className="text-slate-300">
                Para convidar amigos em outros celulares, cadastre as variáveis de ambiente do Supabase na sua hospedagem (Vercel):
              </p>
              <ul className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 font-mono text-[11px] text-amber-300 space-y-1">
                <li>VITE_SUPABASE_URL</li>
                <li>VITE_SUPABASE_ANON_KEY</li>
              </ul>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(shareUrl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    } catch {
                      // ignora
                    }
                    setDemoWarningOpen(false);
                  }}
                  className="flex-1 rounded-xl bg-slate-800 hover:bg-slate-700 py-2.5 font-bold text-slate-200"
                >
                  Copiar link mesmo assim
                </button>
                <button
                  type="button"
                  onClick={() => setDemoWarningOpen(false)}
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 font-black text-slate-950"
                >
                  Entendi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
