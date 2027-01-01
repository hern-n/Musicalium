import { es, type MessageKey } from './es.ts';
import { en } from './en.ts';

export type Locale = 'es' | 'en';
export function resolveLocale(language: string): Locale {
  return language.toLowerCase().split(/[-_]/)[0] === 'en' ? 'en' : 'es';
}
export type LanguagePreference = 'system' | Locale;
const LANGUAGE_KEY = 'musicalium.language';
export function getLanguagePreference(): LanguagePreference {
  const saved = typeof window === 'undefined' ? null : localStorage.getItem(LANGUAGE_KEY);
  return saved === 'es' || saved === 'en' ? saved : 'system';
}
function preferredLocale(preference: LanguagePreference): Locale {
  return preference === 'system' ? resolveLocale(typeof navigator === 'undefined' ? 'es' : navigator.language) : preference;
}
export let locale = preferredLocale(getLanguagePreference());
export function setLanguagePreference(preference: LanguagePreference) {
  localStorage.setItem(LANGUAGE_KEY, preference);
  locale = preferredLocale(preference);
  document.documentElement.lang = locale;
}
const catalogs: Record<Locale, Record<MessageKey, string>> = { es, en };
export function translate(language: Locale, key: MessageKey, values: Record<string, string | number> = {}): string {
  return catalogs[language][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : placeholder);
}
export function t(key: MessageKey, values: Record<string, string | number> = {}): string {
  return translate(locale, key, values);
}
