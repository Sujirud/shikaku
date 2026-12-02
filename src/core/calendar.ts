// Calendar dates as `YYYY-MM-DD` text: how daily puzzles are named and solves are dated. Dates come
// from the device's own calendar, so players everywhere get the same puzzles on the same date.

/** `YYYY-MM-DD` naming a day that exists in the Gregorian calendar. */
export function isCalendarDate(value: string): boolean {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return days !== undefined && day >= 1 && day <= days;
}

/** The date a moment falls on in the device's time zone. */
export function localDate(moment: Date): string {
  const pad = (n: number, width: number) => String(n).padStart(width, '0');
  return `${pad(moment.getFullYear(), 4)}-${pad(moment.getMonth() + 1, 2)}-${pad(moment.getDate(), 2)}`;
}

/**
 * Days from 1 January 1970 to a date. Days are counted on the calendar, not on the clock, so each
 * date is one day however many hours a clock change gives it.
 */
export function dayNumber(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

/** The date some days after (or, given a negative count, before) another. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** A month, as `YYYY-MM`, some months after (or before) another. */
export function addMonths(month: string, months: number): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + months, 1)).toISOString().slice(0, 7);
}

/** A month's dates in weeks from Monday to Sunday, as a calendar shows them: null where a week runs into the month before or after. */
export function monthWeeks(month: string): (string | null)[][] {
  const first = `${month}-01`;
  // 1 January 1970 was a Thursday, three days after a Monday.
  const blanks = (dayNumber(first) + 3) % 7;
  const days: (string | null)[] = Array(blanks).fill(null);
  for (let date = first; date.startsWith(month); date = addDays(date, 1)) days.push(date);
  while (days.length % 7) days.push(null);
  return Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7));
}

/** The moment the device's date next changes. Where the clocks skip midnight, the day starts when they land. */
export function nextDayStart(moment: Date): Date {
  return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate() + 1);
}
