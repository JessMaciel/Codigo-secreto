import type { WordLanguage } from '../types/game';
import { WORDS_PT_BR } from './words';
import { WORDS_EN } from './wordsEn';
import { WORDS_FR } from './wordsFr';

export interface WordLanguageOption {
  id: WordLanguage;
  label: string;
  shortLabel: string;
  flag: string;
}

export const WORD_LANGUAGE_OPTIONS: readonly WordLanguageOption[] = [
  { id: 'pt', label: 'Português', shortLabel: 'PT', flag: '🇧🇷' },
  { id: 'en', label: 'English', shortLabel: 'EN', flag: '🇺🇸' },
  { id: 'fr', label: 'Français', shortLabel: 'FR', flag: '🇫🇷' },
];

export function getWordsForLanguage(language: WordLanguage = 'pt'): readonly string[] {
  switch (language) {
    case 'en':
      return WORDS_EN;
    case 'fr':
      return WORDS_FR;
    case 'pt':
    default:
      return WORDS_PT_BR;
  }
}

export function getLanguageLabel(language: WordLanguage = 'pt'): string {
  return WORD_LANGUAGE_OPTIONS.find((opt) => opt.id === language)?.label ?? 'Português';
}
