import en, { type LocaleKey } from './locales/en';
import ru from './locales/ru';
import bg from './locales/bg';
import fr from './locales/fr';
import de from './locales/de';
import srLatn from './locales/sr-Latn';
import srCyrillic from './locales/sr-Cyrl';
import type { LanguageCode, SerbianScript } from './engine/settings';

export const locales = {
  en,
  ru,
  'sr-Cyrl': srCyrillic,
  'sr-Latn': srLatn,
  bg,
  fr,
  de,
} as const;

export type LocaleId = keyof typeof locales;

export const languages: Record<LanguageCode, string> = {
  en: 'English',
  ru: 'Русский',
  sr: 'Српски / Srpski',
  bg: 'Български',
  fr: 'Français',
  de: 'Deutsch',
};

export const localeFor = ({ language, script }: { language: LanguageCode; script: SerbianScript }): LocaleId =>
  language === 'sr' ? (script === 'lat' ? 'sr-Latn' : 'sr-Cyrl') : language;

const numberFormats = new Map<LocaleId, Intl.NumberFormat>();

function formatNumber(locale: LocaleId, value: number): string {
  let formatter = numberFormats.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale);
    numberFormats.set(locale, formatter);
  }
  return formatter.format(value);
}

export function translate(
  locale: LocaleId,
  key: LocaleKey | string,
  variables: Record<string, string | number> = {},
): string {
  const dict = locales[locale] as Record<string, string>;
  const fallback = en as Record<string, string>;
  const template = dict?.[key] ?? fallback[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = variables[name];
    if (value === undefined) return '';
    return typeof value === 'number' ? formatNumber(locale, value) : String(value);
  });
}

export const seatNameKeys = ['you', 'mira', 'lev', 'nika'] as const;
