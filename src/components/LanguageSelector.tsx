import { Globe } from 'lucide-react';
import { UI_LANGUAGE_OPTIONS, type Translations, type UILanguage } from '../i18n/translations';

interface LanguageSelectorProps {
  language: UILanguage;
  t: Translations;
  onChange: (lang: UILanguage) => void;
}

export function LanguageSelector({ language, t, onChange }: LanguageSelectorProps) {
  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-full bg-slate-900 border border-slate-800 p-0.5"
      title={`${t.uiLanguageTitle} — ${t.uiLanguageNote}`}
    >
      <Globe className="w-3 h-3 text-slate-400 ml-1.5 mr-0.5 shrink-0" aria-hidden="true" />
      {UI_LANGUAGE_OPTIONS.map((opt) => {
        const active = opt.id === language;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold transition ${
              active
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
            aria-label={`${opt.label} (${t.uiLanguageTitle})`}
          >
            {opt.short}
          </button>
        );
      })}
    </div>
  );
}
