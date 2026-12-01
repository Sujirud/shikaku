import { formatClock, formatPercent as percent } from './format';
import en from './en';

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;

export type Language = {
  code: string;
  /** The language's name in that language, as shown in Settings. */
  name: string;
  messages: Messages;
  /** Scripts with tall marks (Thai, for example) need more line height than Latin. */
  lineHeight: number;
};

export const languages: Language[] = [{ code: 'en', name: 'English', messages: en, lineHeight: 1.35 }];

/** The first supported language among the browser's preferences, else English. */
export function systemLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    const match = languages.find((l) => l.code === base);
    if (match) return match;
  }
  return languages[0];
}

function format(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole));
}

const current = $state({ language: languages[0] });

export function setLanguage(language: Language) {
  current.language = language;
  document.documentElement.lang = language.code;
  document.documentElement.style.setProperty('--line-height', String(language.lineHeight));
}

/** Play time in the current language; reactive inside components. */
export function formatTime(ms: number): string {
  return formatClock(ms, current.language.code);
}

/** A ratio as a percentage in the current language; reactive inside components. */
export function formatPercent(ratio: number): string {
  return percent(ratio, current.language.code);
}

/** Translated text for the current language; reactive inside components. */
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  return format(current.language.messages[key], params);
}
