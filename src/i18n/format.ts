/**
 * The locale for numbers and dates in a UI language: the browser's first preference in that
 * language keeps its region (en-GB writes "30 Nov", en-US "Nov 30"), otherwise the bare language.
 */
export function formattingLocale(language: string, preferred: readonly string[]): string {
  return preferred.find((tag) => tag.toLowerCase().split('-')[0] === language) ?? language;
}

/** Play time as `m:ss`, or `h:mm:ss` from an hour on, with the locale's digits. */
export function formatClock(ms: number, locale: string): string {
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = total % 60;
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  const padded = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  return hours > 0
    ? `${plain.format(hours)}:${padded.format(minutes)}:${padded.format(seconds)}`
    : `${plain.format(minutes)}:${padded.format(seconds)}`;
}

/** A ratio as a whole percentage, such as 1.5 → "150%". */
export function formatPercent(ratio: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(ratio);
}

const dateStyles = {
  /** 30 Nov */
  short: { day: 'numeric', month: 'short' },
  /** Mon 30 Nov */
  day: { weekday: 'short', day: 'numeric', month: 'short' },
  /** Monday, 30 November 2026 */
  long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  /** November 2026, from any date in it */
  month: { month: 'long', year: 'numeric' },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateStyle = keyof typeof dateStyles;

// A calendar writes dozens of dates at a time, and making a formatter costs far more than using one.
const dateFormats = new Map<string, Intl.DateTimeFormat>();

/** A `YYYY-MM-DD` date in the locale's words. A date names a day, not a moment, so it is written in UTC, where the device's time zone cannot move it. */
export function formatDate(date: string, style: DateStyle, locale: string): string {
  const key = `${locale}|${style}`;
  let format = dateFormats.get(key);
  if (!format) dateFormats.set(key, (format = new Intl.DateTimeFormat(locale, { ...dateStyles[style], timeZone: 'UTC' })));
  const [year, month, day] = date.split('-').map(Number);
  return format.format(Date.UTC(year, month - 1, day));
}

/** The weekdays from Monday, as calendar column headings and their full names. */
export function weekdayNames(locale: string): { narrow: string; long: string }[] {
  const narrow = new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' });
  const long = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });
  // 5 January 1970 was a Monday.
  return Array.from({ length: 7 }, (_, day) => {
    const moment = Date.UTC(1970, 0, 5 + day);
    return { narrow: narrow.format(moment), long: long.format(moment) };
  });
}
