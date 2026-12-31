import type { BuildingType, GoodsType } from '../types';

export interface BuildingVisual {
  bg: string;
  builtBg: string;
  border: string;
  text: string;
  accentHex: string;
  fillHex: string;
  builtFillHex: string;
  symbol: string;
}

export const BUILDING_VISUALS: Record<BuildingType, BuildingVisual> = {
  farm: {
    bg: 'bg-emerald-950/80',
    builtBg: 'bg-emerald-600',
    border: 'border-emerald-500/70',
    text: 'text-emerald-200',
    accentHex: '#34d399',
    fillHex: '#064e3b',
    builtFillHex: '#059669',
    symbol: '🌾',
  },
  mill: {
    bg: 'bg-amber-950/80',
    builtBg: 'bg-amber-600',
    border: 'border-amber-500/70',
    text: 'text-amber-200',
    accentHex: '#fbbf24',
    fillHex: '#78350f',
    builtFillHex: '#d97706',
    symbol: '⚙️',
  },
  workshop: {
    bg: 'bg-teal-950/80',
    builtBg: 'bg-teal-600',
    border: 'border-teal-500/70',
    text: 'text-teal-200',
    accentHex: '#2dd4bf',
    fillHex: '#134e4a',
    builtFillHex: '#0d9488',
    symbol: '🔨',
  },
  manor: {
    bg: 'bg-orange-950/80',
    builtBg: 'bg-orange-600',
    border: 'border-orange-500/70',
    text: 'text-orange-200',
    accentHex: '#fb923c',
    fillHex: '#7c2d12',
    builtFillHex: '#ea580c',
    symbol: '🏛️',
  },
  port: {
    bg: 'bg-sky-950/80',
    builtBg: 'bg-sky-600',
    border: 'border-sky-500/70',
    text: 'text-sky-200',
    accentHex: '#38bdf8',
    fillHex: '#0c4a6e',
    builtFillHex: '#0284c7',
    symbol: '⚓',
  },
  chapel: {
    bg: 'bg-yellow-950/80',
    builtBg: 'bg-yellow-500',
    border: 'border-yellow-400/80',
    text: 'text-yellow-100',
    accentHex: '#facc15',
    fillHex: '#713f12',
    builtFillHex: '#ca8a04',
    symbol: '🔔',
  },
};

export const DISTRICT_STROKES = [
  '#34d399', // District 0 (Norte)
  '#fb923c', // District 1 (Leste)
  '#38bdf8', // District 2 (Oeste)
  '#facc15', // District 3 (Sul-Oeste)
  '#c084fc', // District 4 (Sul-Leste)
];

export const GOODS_VISUALS: Record<GoodsType, { badge: string; symbol: string }> = {
  coffee: { badge: 'bg-amber-900/80 border-amber-600 text-amber-100', symbol: '☕' },
  sugar: { badge: 'bg-slate-200 border-slate-400 text-slate-900', symbol: '🧂' },
  cocoa: { badge: 'bg-orange-950/90 border-orange-600 text-orange-100', symbol: '🍫' },
};
