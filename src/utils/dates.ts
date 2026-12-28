const DAY_MS = 24 * 60 * 60 * 1000;

export const getToday = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zagreb' }).format(now);

export const addDays = (day: string, count: number): string =>
  new Date(Date.parse(day) + count * DAY_MS).toISOString().slice(0, 10);

export const getDaysLeft = (deadline: string, today: string): number =>
  (Date.parse(deadline) - Date.parse(today)) / DAY_MS;

export function formatDay(day: string, locale: string): string {
  if (locale === 'hr') {
    const [, month, date] = day.split('-').map(Number);

    return `${date}. ${month}.`;
  }

  return new Date(day).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  });
}
