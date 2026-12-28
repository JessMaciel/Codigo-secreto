import type { UILanguage } from '../i18n/translations';
import type { WordLanguage } from '../types/game';
import { MULTILINGUAL_WORDS, type MultilingualWord } from './multilingualWords';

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

const WORD_LOOKUP = new Map<string, MultilingualWord>();
for (const entry of MULTILINGUAL_WORDS) {
  WORD_LOOKUP.set(entry.id, entry);
  WORD_LOOKUP.set(entry.pt, entry);
  WORD_LOOKUP.set(entry.en, entry);
  WORD_LOOKUP.set(entry.fr, entry);
}

export function getMultilingualWordIds(): string[] {
  return MULTILINGUAL_WORDS.map((w) => w.id);
}

export function resolveCardWord(wordOrId: string, language: UILanguage): string {
  const entry = WORD_LOOKUP.get(wordOrId);
  if (!entry) return wordOrId;
  return entry[language];
}

export function getWordsForLanguage(language: WordLanguage = 'pt'): readonly string[] {
  return MULTILINGUAL_WORDS.map((w) => w[language]);
}

export function getLanguageLabel(language: WordLanguage = 'pt'): string {
  return WORD_LANGUAGE_OPTIONS.find((opt) => opt.id === language)?.label ?? 'Português';
}
