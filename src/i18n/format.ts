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
