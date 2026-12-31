import { es, type MessageKey } from './es.ts';
import { en } from './en.ts';

export type Locale = 'es' | 'en';
export function resolveLocale(language: string): Locale {
  return language.toLowerCase().split(/[-_]/)[0] === 'en' ? 'en' : 'es';
}
export const locale: Locale = resolveLocale(typeof navigator === 'undefined' ? 'es' : navigator.language);
const catalogs: Record<Locale, Record<MessageKey, string>> = { es, en };
export function translate(language: Locale, key: MessageKey, values: Record<string, string | number> = {}): string {
  return catalogs[language][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : placeholder);
}
export function t(key: MessageKey, values: Record<string, string | number> = {}): string {
  return translate(locale, key, values);
}
