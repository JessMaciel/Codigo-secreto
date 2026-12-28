import { Check, Lock, Target } from 'lucide-react';
import { ROLE_VISUALS } from '../game/theme';
import type { Translations } from '../i18n/translations';
import type { CardRole, DuetSide, PlayerPresence, RevealedCard } from '../types/game';
import { RoleIcon } from './RoleIcon';

export interface HiddenBetMarker {
  playerId: string;
  playerName: string;
  locked: boolean;
}

interface BoardCardProps {
  word: string;
  index: number;
  gridDim: 5 | 6;
  isZoomed: boolean;
  isSpymaster: boolean;
  isFinished: boolean;
  /** Somente preenchido para Espião Mestre, Modo Dupla (próprio mapa) ou após o fim da partida. */
  secretRole: CardRole | null;
  revealed: RevealedCard | undefined;
  /** Jogadores que marcaram esta carta em tempo real (equipe da vez). */
  markedBy: PlayerPresence[];
  /** Marcadores de aposta escondida (visíveis APENAS para operativos da mesma equipe em espera). */
  hiddenBetMarkers: HiddenBetMarker[];
  /** Se o jogador atual está selecionando esta carta como rascunho de aposta escondida. */
  isDraftHiddenBet: boolean;
  /** Modo Dupla: lados onde a carta foi testada e era neutra (ex: ['A'] ou ['A','B']). */
  duetNeutralSides?: DuetSide[];
  /** Animação recém-revelada (flip ou shake). */
  justRevealedAnim: 'flip' | 'shake' | null;
  canGuess: boolean;
  canHiddenBet: boolean;
  isMyMark: boolean;
  t: Translations;
  onSelect: (index: number) => void;
}

function getCardFontSize(length: number, gridDim: 5 | 6, isZoomed: boolean): string {
  if (isZoomed) {
    if (length >= 12) return 'clamp(9.5px, 2.5vw, 12.5px)';
    if (length >= 9) return 'clamp(10.5px, 2.9vw, 14px)';
    return 'clamp(12.5px, 3.5vw, 16px)';
  }

  if (gridDim === 6) {
    // 6x6 no modo retrato (~54px-64px de largura no celular)
    if (length >= 11) return 'clamp(6.2px, 1.65vw, 9.5px)';
    if (length >= 9) return 'clamp(6.8px, 1.85vw, 10.5px)';
    if (length >= 7) return 'clamp(7.8px, 2.1vw, 11.5px)';
    return 'clamp(9.2px, 2.5vw, 13px)';
  }

  // 5x5 no modo retrato (~66px-78px de largura no celular)
  if (length >= 11) return 'clamp(7.0px, 1.9vw, 11px)';
  if (length >= 9) return 'clamp(7.8px, 2.15vw, 12px)';
  if (length >= 8) return 'clamp(8.6px, 2.35vw, 13px)';
  if (length >= 6) return 'clamp(9.6px, 2.65vw, 14px)';
  return 'clamp(11px, 3.05vw, 15.5px)';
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
  markedBy,
  hiddenBetMarkers,
  isDraftHiddenBet,
  duetNeutralSides = [],
  justRevealedAnim,
  canGuess,
  canHiddenBet,
  isMyMark,
  t,
  onSelect,
}: BoardCardProps) {
  const isRevealed = Boolean(revealed);
  const displayRole: CardRole | null = revealed?.role ?? (isSpymaster || isFinished ? secretRole : null);
  const visual = displayRole ? ROLE_VISUALS[displayRole] : null;
  const cardFontSize = getCardFontSize(word.length, gridDim, isZoomed);

  const roleShortLabel =
    displayRole === 'red'
      ? t.teamRedShort
      : displayRole === 'blue'
        ? t.teamBlueShort
        : displayRole === 'green'
          ? t.teamGreenShort
          : displayRole === 'neutral'
            ? t.neutralShort
            : displayRole === 'assassin'
              ? t.assassinShort
              : '';

  const roleFullLabel =
    displayRole === 'red'
      ? t.teamPrefix(t.teamRed)
      : displayRole === 'blue'
        ? t.teamPrefix(t.teamBlue)
        : displayRole === 'green'
          ? t.teamPrefix(t.teamGreen)
          : displayRole === 'neutral'
            ? t.neutral
            : displayRole === 'assassin'
              ? t.assassin
              : '';

  const heightClass = isZoomed
    ? 'min-h-[84px] sm:min-h-[96px] p-1.5'
    : gridDim === 6
      ? 'min-h-[54px] sm:min-h-[76px] px-0.5 py-1 sm:p-1.5'
      : 'min-h-[64px] sm:min-h-[86px] px-0.5 py-1.5 sm:p-1.5';

  let containerStyle = 'bg-slate-100 border-slate-300 text-slate-900 shadow-sm';
  let textExtra = '';

  if (isRevealed && visual) {
    if (isSpymaster && !isFinished) {
      containerStyle = `${visual.revealedBg} ${visual.revealedBorder} ${visual.revealedText} opacity-40`;
      textExtra = 'line-through decoration-2';
    } else if (revealed?.role === 'assassin') {
      containerStyle = `${visual.revealedBg} ${visual.revealedBorder} ${visual.revealedText} shadow-lg shadow-red-600/40 ring-2 ring-red-500 animate-pulse`;
    } else {
      containerStyle = `${visual.revealedBg} ${visual.revealedBorder} ${visual.revealedText} shadow-inner`;
    }
  } else if (visual && (isSpymaster || isFinished)) {
    containerStyle = `${visual.spyBg} ${visual.spyBorder} ${visual.spyText}`;
    if (isFinished && !isRevealed) {
      containerStyle += ' opacity-85 border-dashed';
    }
  } else if (isMyMark) {
    containerStyle =
      'bg-amber-100 border-amber-400 text-slate-950 ring-2 ring-amber-400 scale-[1.03] z-10 shadow-lg';
  } else if (isDraftHiddenBet || hiddenBetMarkers.length > 0) {
    // Estilo visual distinto (roxo tracejado + alvo/cadeado) para apostas escondidas
    containerStyle =
      'bg-violet-100 border-dashed border-violet-500 text-slate-950 ring-2 ring-violet-400/80 shadow-md';
  } else if (markedBy.length > 0) {
    containerStyle =
      'bg-amber-50 border-amber-300 text-slate-950 ring-1 ring-amber-300/80 shadow-md';
  } else if (canGuess || canHiddenBet) {
    containerStyle =
      'bg-slate-100 border-slate-300 text-slate-900 hover:bg-white hover:border-amber-300 active:scale-95 shadow-sm';
  }

  const animClass =
    justRevealedAnim === 'shake'
      ? 'animate-card-shake'
      : justRevealedAnim === 'flip'
        ? 'animate-card-flip'
        : '';

  const interactive = (canGuess || canHiddenBet) && !isRevealed;

  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={() => interactive && onSelect(index)}
      aria-label={`${word}${roleFullLabel ? ` - ${roleFullLabel}` : ''}`}
      className={`relative flex flex-col items-center justify-center rounded-lg border-2 transition-all duration-150 select-none overflow-hidden ${heightClass} ${containerStyle} ${animClass} ${
        interactive ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      {/* Indicador de acessibilidade */}
      {displayRole && visual && (
        <span
          className={`absolute top-0.5 right-0.5 flex items-center gap-0.5 rounded px-0.5 py-0.5 ${
            isZoomed ? 'text-[10px]' : 'text-[8px] sm:text-[10px]'
          } opacity-90`}
          title={roleFullLabel}
        >
          <RoleIcon role={displayRole} className={isZoomed ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5'} />
        </span>
      )}

      {/* Selo de carta revelada para Espião Mestre */}
      {isRevealed && isSpymaster && (
        <span className="absolute top-0.5 left-0.5 opacity-80" aria-hidden="true">
          <Check className={isZoomed ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5 sm:w-3 sm:h-3'} />
        </span>
      )}

      {/* Selo de aposta escondida (alvo ou cadeado) visível apenas para operativos da mesma equipe em espera */}
      {!isRevealed && (isDraftHiddenBet || hiddenBetMarkers.length > 0) && (
        <span
          className="absolute top-0.5 left-0.5 text-violet-700"
          aria-hidden="true"
        >
          {hiddenBetMarkers.some((m) => m.locked) ? (
            <Lock className={isZoomed ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5 sm:w-3 sm:h-3'} />
          ) : (
            <Target className={isZoomed ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5 sm:w-3 sm:h-3'} />
          )}
        </span>
      )}

      {/* Palavra (sempre em 1 linha com padding lateral seguro para não cortar nas bordas) */}
      <span
        style={{ fontSize: cardFontSize }}
        className={`w-full text-center font-extrabold tracking-tight uppercase whitespace-nowrap leading-none px-1 ${textExtra}`}
      >
        {word}
      </span>

      {/* Marcadores discretos de erro neutro no Modo Dupla (não bloqueia a carta!) */}
      {!isRevealed && duetNeutralSides.length > 0 && (
        <div className="mt-0.5 flex items-center justify-center gap-0.5">
          {duetNeutralSides.map((side) => (
            <span
              key={side}
              className="rounded-full bg-amber-300/90 text-amber-950 px-1 text-[7.5px] sm:text-[9px] font-black leading-tight"
              title={`Neutral (${side})`}
            >
              ×{side}
            </span>
          ))}
        </div>
      )}

      {/* Badges ao vivo de aposta escondida (somente mesma equipe operativa) */}
      {!isRevealed && hiddenBetMarkers.length > 0 && (
        <div className="mt-0.5 flex flex-wrap items-center justify-center gap-0.5 max-w-full px-0.5">
          {hiddenBetMarkers.slice(0, 3).map((m) => (
            <span
              key={m.playerId}
              title={m.playerName}
              className="rounded-full bg-violet-600 text-white px-1 py-0.2 text-[7.5px] sm:text-[9px] font-black leading-tight shadow"
            >
              {isZoomed ? m.playerName.slice(0, 6) : m.playerName.slice(0, 2).toUpperCase()}
            </span>
          ))}
        </div>
      )}

      {/* Badges ao vivo com inicial/apelido de quem marcou a carta (equipe ativa) */}
      {!isRevealed && markedBy.length > 0 && (
        <div className="mt-0.5 flex flex-wrap items-center justify-center gap-0.5 max-w-full px-0.5">
          {markedBy.slice(0, 3).map((m) => {
            const badgeBg = m.team ? ROLE_VISUALS[m.team].badgeBg : 'bg-amber-500';
            const badgeText = m.team ? ROLE_VISUALS[m.team].badgeText : 'text-slate-950';
            const shortName = isZoomed ? m.name.slice(0, 6) : m.name.slice(0, 2).toUpperCase();
            return (
              <span
                key={m.playerId}
                title={m.name}
                className={`rounded-full px-1 py-0.2 text-[7.5px] sm:text-[9px] font-black leading-tight shadow ${badgeBg} ${badgeText}`}
              >
                {shortName}
              </span>
            );
          })}
          {markedBy.length > 3 && (
            <span className="rounded-full bg-slate-800 text-white px-1 text-[7.5px] font-bold">
              +{markedBy.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Rótulo acessível discreto no modo lupa */}
      {isZoomed && displayRole && visual && (
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider opacity-85">
          {visual.symbol} {roleShortLabel}
        </span>
      )}
    </button>
  );
}
