import type { CardRole, TeamId } from '../types/game';

export interface RoleVisualConfig {
  label: string;
  shortLabel: string;
  /** Símbolo geométrico/acessível (além do ícone Lucide) para daltonismo */
  symbol: string;
  /** Cor principal de destaque */
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  /** Estilo da carta revelada (Operativo e Espião) */
  revealedBg: string;
  revealedBorder: string;
  revealedText: string;
  /** Estilo do mapa do Espião Mestre (carta ainda não revelada) */
  spyBg: string;
  spyBorder: string;
  spyText: string;
  /** Cor do anel/foco */
  ringClass: string;
  /** Fundo suave para banner de turno */
  bannerBg: string;
  bannerBorder: string;
}

export const ROLE_VISUALS: Record<CardRole, RoleVisualConfig> = {
  red: {
    label: 'Vermelha',
    shortLabel: 'VERM',
    symbol: '◆',
    badgeBg: 'bg-rose-600',
    badgeText: 'text-white',
    badgeBorder: 'border-rose-400',
    revealedBg: 'bg-rose-600',
    revealedBorder: 'border-rose-300',
    revealedText: 'text-white',
    spyBg: 'bg-rose-950/85',
    spyBorder: 'border-rose-500',
    spyText: 'text-rose-100',
    ringClass: 'ring-rose-400',
    bannerBg: 'bg-rose-600/20',
    bannerBorder: 'border-rose-500/60',
  },
  blue: {
    label: 'Azul',
    shortLabel: 'AZUL',
    symbol: '▲',
    badgeBg: 'bg-sky-600',
    badgeText: 'text-white',
    badgeBorder: 'border-sky-400',
    revealedBg: 'bg-sky-600',
    revealedBorder: 'border-sky-300',
    revealedText: 'text-white',
    spyBg: 'bg-sky-950/85',
    spyBorder: 'border-sky-500',
    spyText: 'text-sky-100',
    ringClass: 'ring-sky-400',
    bannerBg: 'bg-sky-600/20',
    bannerBorder: 'border-sky-500/60',
  },
  green: {
    label: 'Verde',
    shortLabel: 'VERD',
    symbol: '●',
    badgeBg: 'bg-emerald-600',
    badgeText: 'text-white',
    badgeBorder: 'border-emerald-400',
    revealedBg: 'bg-emerald-600',
    revealedBorder: 'border-emerald-300',
    revealedText: 'text-white',
    spyBg: 'bg-emerald-950/85',
    spyBorder: 'border-emerald-500',
    spyText: 'text-emerald-100',
    ringClass: 'ring-emerald-400',
    bannerBg: 'bg-emerald-600/20',
    bannerBorder: 'border-emerald-500/60',
  },
  neutral: {
    label: 'Neutra',
    shortLabel: 'NEUT',
    symbol: '—',
    badgeBg: 'bg-amber-200',
    badgeText: 'text-amber-950',
    badgeBorder: 'border-amber-300',
    revealedBg: 'bg-amber-200/90',
    revealedBorder: 'border-amber-100',
    revealedText: 'text-amber-950',
    spyBg: 'bg-stone-800/90',
    spyBorder: 'border-amber-300/45',
    spyText: 'text-amber-100/90',
    ringClass: 'ring-amber-300',
    bannerBg: 'bg-amber-200/15',
    bannerBorder: 'border-amber-300/40',
  },
  assassin: {
    label: 'Assassino',
    shortLabel: 'ASSA',
    symbol: '✕',
    badgeBg: 'bg-zinc-950',
    badgeText: 'text-zinc-100',
    badgeBorder: 'border-zinc-500',
    revealedBg: 'bg-zinc-950',
    revealedBorder: 'border-red-500',
    revealedText: 'text-red-200',
    spyBg: 'bg-zinc-950',
    spyBorder: 'border-dashed border-red-400',
    spyText: 'text-red-300',
    ringClass: 'ring-red-500',
    bannerBg: 'bg-zinc-900',
    bannerBorder: 'border-red-500/60',
  },
};

export function getTeamLabel(team: TeamId): string {
  return `Equipe ${ROLE_VISUALS[team].label}`;
}
