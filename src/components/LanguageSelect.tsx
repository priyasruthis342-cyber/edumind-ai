import { Globe, ChevronDown } from 'lucide-react';
import { LANGUAGES } from '@/lib/i18n';
import { useApp } from '@/context/useApp';
import type { LanguageCode } from '@/types';

export function LanguageSelect() {
  const { language, setLanguage, t } = useApp();
  return (
    <label className="inline-flex items-center gap-1 sm:gap-1.5 rounded-full border border-stone-200 bg-white/95 px-2 py-1 sm:px-2.5 sm:py-1 text-xs font-bold text-[#1F2347] shadow-2xs transition-all hover:border-indigo-400 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 shrink-0 cursor-pointer">
      <Globe className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden />
      <span className="sr-only">{t('languageLabel')}</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as LanguageCode)}
        className="cursor-pointer bg-transparent text-[11px] sm:text-xs font-bold text-[#1F2347] focus:outline-none pr-0.5"
      >
        {LANGUAGES.map((option) => (
          <option key={option.code} value={option.code}>
            {option.code === 'ta' ? 'தமிழ்' : option.code === 'en' ? 'English' : option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="h-3 w-3 text-stone-400 shrink-0 pointer-events-none -ml-0.5" />
    </label>
  );
}
