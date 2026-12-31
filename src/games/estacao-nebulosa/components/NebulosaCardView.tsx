import type { UILanguage } from '../../../i18n/translations';
import { getCardDef } from '../data/cards';
import type { NebulosaTranslations } from '../i18n/translations';
import type { CardCategory } from '../types';

const CATEGORY_STYLES: Record<
  CardCategory,
  { bg: string; border: string; badge: string; title: string }
> = {
  production: {
    bg: 'bg-emerald-950/75',
    border: 'border-emerald-500/60',
    badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    title: 'text-emerald-100',
  },
  commerce: {
    bg: 'bg-purple-950/75',
    border: 'border-purple-500/60',
    badge: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    title: 'text-purple-100',
  },
  bonus: {
    bg: 'bg-amber-950/70',
    border: 'border-amber-400/60',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    title: 'text-amber-100',
  },
};

interface NebulosaCardViewProps {
  cardId: string;
  uiLanguage: UILanguage;
  nt: NebulosaTranslations;
  hasCargo?: boolean;
  effectiveCost?: number;
  selected?: boolean;
  discardSelected?: boolean;
  compact?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export function NebulosaCardView({
  cardId,
  uiLanguage,
  nt,
  hasCargo = false,
  effectiveCost,
  selected = false,
  discardSelected = false,
  compact = false,
  disabled = false,
  onClick,
}: NebulosaCardViewProps) {
  const def = getCardDef(cardId);
  const style = CATEGORY_STYLES[def.category];
  const displayCost = effectiveCost ?? def.cost;
  const isDiscounted = effectiveCost !== undefined && effectiveCost < def.cost;

  const interactive = Boolean(onClick) && !disabled;
  const ringClass = selected
    ? 'ring-2 ring-sky-400 border-sky-300 scale-[1.01] shadow-lg shadow-sky-500/20'
    : discardSelected
      ? 'ring-2 ring-rose-400 border-rose-400 bg-rose-950/50'
      : style.border;

  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={() => interactive && onClick?.()}
      className={`w-full text-left rounded-xl border-2 p-2.5 transition flex flex-col gap-1.5 relative ${style.bg} ${ringClass} ${
        interactive ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
      } ${disabled && onClick ? 'opacity-55' : ''}`}
    >
      {/* Topo: Custo (esquerda) + Pontos de Estrela (direita) */}
      <div className="flex items-center justify-between gap-1">
        <span
          className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-black ${
            isDiscounted
              ? 'bg-emerald-500 text-slate-950 border-emerald-300'
              : 'bg-slate-950/90 text-slate-200 border-slate-700'
          }`}
        >
          🃏 {displayCost}
        </span>

        <div className="flex items-center gap-1">
          {hasCargo && (
            <span className="inline-flex items-center rounded-full bg-emerald-400 text-slate-950 px-1.5 py-0.5 text-[9px] font-black shadow animate-pulse">
              {nt.cargoBadge}
            </span>
          )}
          <span className="inline-flex items-center rounded-md bg-slate-950/90 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
            ⭐ {def.vp}
          </span>
        </div>
      </div>

      {/* Ícone grande + Título + Categoria */}
      <div className="flex items-center gap-2 min-w-0">
        <span className={compact ? 'text-xl leading-none shrink-0' : 'text-2xl leading-none shrink-0'}>
          {def.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className={`font-black leading-tight truncate ${compact ? 'text-xs' : 'text-sm'} ${style.title}`}>
            {def.title[uiLanguage]}
          </div>
          <span
            className={`inline-block mt-0.5 rounded border px-1 py-0 text-[9px] font-bold uppercase ${style.badge}`}
          >
            {nt.categories[def.category]}
          </span>
        </div>
      </div>

      {/* 1 frase curta explicando o efeito */}
      <p className={`text-slate-200/90 leading-snug ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
        {def.desc[uiLanguage]}
      </p>
    </button>
  );
}
