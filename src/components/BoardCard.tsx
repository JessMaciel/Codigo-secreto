import { Check } from 'lucide-react';
import { ROLE_VISUALS } from '../game/theme';
import type { CardRole, RevealedCard } from '../types/game';
import { RoleIcon } from './RoleIcon';

interface BoardCardProps {
  word: string;
  index: number;
  gridDim: 5 | 6;
  isZoomed: boolean;
  isSpymaster: boolean;
  isFinished: boolean;
  /** Somente preenchido para Espião Mestre ou após o fim da partida. */
  secretRole: CardRole | null;
  revealed: RevealedCard | undefined;
  canGuess: boolean;
  isPendingConfirm: boolean;
  onSelect: (index: number) => void;
}

function getWordFontClass(word: string, gridDim: 5 | 6, isZoomed: boolean): string {
  const len = word.length;
  if (isZoomed) {
    if (len >= 12) return 'text-xs sm:text-sm';
    if (len >= 9) return 'text-sm sm:text-base';
    return 'text-base sm:text-lg';
  }

  if (gridDim === 6) {
    // 6x6 no modo retrato precisa caber em ~55px-62px de largura no celular
    if (len >= 11) return 'text-[8px] sm:text-xs leading-[1.05]';
    if (len >= 9) return 'text-[9px] sm:text-xs leading-[1.08]';
    if (len >= 7) return 'text-[9.5px] sm:text-xs leading-[1.1]';
    return 'text-[10.5px] sm:text-sm leading-tight';
  }

  // 5x5 no modo retrato (~66px-74px de largura no celular)
  if (len >= 11) return 'text-[8.5px] sm:text-xs leading-[1.08]';
  if (len >= 9) return 'text-[9.5px] sm:text-sm leading-tight';
  if (len >= 8) return 'text-[10px] sm:text-sm leading-tight';
  if (len >= 7) return 'text-[10.5px] sm:text-sm leading-tight';
  return 'text-xs sm:text-base leading-tight';
}

export function BoardCard({
  word,
  index,
  gridDim,
  isZoomed,
  isSpymaster,
  isFinished,
  secretRole,
  revealed,
  canGuess,
  isPendingConfirm,
  onSelect,
}: BoardCardProps) {
  const isRevealed = Boolean(revealed);
  const displayRole: CardRole | null = revealed?.role ?? (isSpymaster || isFinished ? secretRole : null);
  const visual = displayRole ? ROLE_VISUALS[displayRole] : null;
  const fontClass = getWordFontClass(word, gridDim, isZoomed);

  const heightClass = isZoomed
    ? 'min-h-[82px] sm:min-h-[96px] p-2'
    : gridDim === 6
      ? 'min-h-[54px] sm:min-h-[76px] px-0.5 py-1 sm:p-2'
      : 'min-h-[62px] sm:min-h-[86px] px-1 py-1.5 sm:p-2';

  let containerStyle = 'bg-slate-100 border-slate-300 text-slate-900 shadow-sm';
  let textExtra = '';

  if (isRevealed && visual) {
    if (isSpymaster && !isFinished) {
      // Para o Espião Mestre: cartas reveladas ficam riscadas e opacas
      containerStyle = `${visual.revealedBg} ${visual.revealedBorder} ${visual.revealedText} opacity-40`;
      textExtra = 'line-through decoration-2';
    } else {
      containerStyle = `${visual.revealedBg} ${visual.revealedBorder} ${visual.revealedText} shadow-inner`;
    }
  } else if (visual && (isSpymaster || isFinished)) {
    // Mapa do Espião Mestre ou revelação final das cartas não abertas
    containerStyle = `${visual.spyBg} ${visual.spyBorder} ${visual.spyText}`;
    if (isFinished && !isRevealed) {
      containerStyle += ' opacity-85 border-dashed';
    }
  } else if (isPendingConfirm) {
    containerStyle =
      'bg-amber-100 border-amber-400 text-slate-950 ring-2 ring-amber-400 scale-[1.03] z-10 shadow-lg';
  } else if (canGuess) {
    containerStyle =
      'bg-slate-100 border-slate-300 text-slate-900 hover:bg-white hover:border-amber-300 active:scale-95 shadow-sm';
  }

  const interactive = canGuess && !isRevealed;

  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={() => interactive && onSelect(index)}
      aria-label={`${word}${displayRole ? ` - ${ROLE_VISUALS[displayRole].label}` : ''}${isRevealed ? ' (revelada)' : ''}`}
      className={`relative flex flex-col items-center justify-center rounded-lg border-2 transition-all duration-150 select-none overflow-hidden ${heightClass} ${containerStyle} ${
        interactive ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      {/* Indicador de acessibilidade (ícone + símbolo) para cartas reveladas ou mapa do Espião */}
      {displayRole && visual && (
        <span
          className={`absolute top-0.5 right-0.5 flex items-center gap-0.5 rounded px-0.5 py-0.5 ${
            isZoomed ? 'text-[10px]' : 'text-[8px] sm:text-[10px]'
          } opacity-90`}
          title={visual.label}
        >
          <RoleIcon role={displayRole} className={isZoomed ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5'} />
        </span>
      )}

      {/* Selo discreto de carta já revelada para Espião Mestre */}
      {isRevealed && isSpymaster && (
        <span className="absolute top-0.5 left-0.5 opacity-80" aria-hidden="true">
          <Check className={isZoomed ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5 sm:w-3 sm:h-3'} />
        </span>
      )}

      {/* Palavra da carta */}
      <span
        className={`w-full text-center font-extrabold tracking-tight uppercase break-words hyphens-none px-0.5 ${fontClass} ${textExtra}`}
      >
        {word}
      </span>

      {/* Banner de confirmação rápida no 1º toque para evitar clique acidental no celular */}
      {isPendingConfirm && !isRevealed && (
        <span className="mt-0.5 rounded bg-amber-500 px-1 py-0.5 text-[8px] sm:text-[10px] font-bold uppercase tracking-wide text-slate-950 leading-none">
          Confirmar?
        </span>
      )}

      {/* Rótulo acessível discreto no modo lupa ou fim de jogo */}
      {isZoomed && displayRole && visual && (
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider opacity-85">
          {visual.symbol} {visual.shortLabel}
        </span>
      )}
    </button>
  );
}
