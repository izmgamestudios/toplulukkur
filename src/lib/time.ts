// src/lib/time.ts

/** Communities are scheduled in Turkey time (UTC+03:00, no DST since 2016). */
export const APP_TIME_ZONE = 'Europe/Istanbul';
const APP_UTC_OFFSET = '+03:00';

/** "2026-12-10T19:30" from <input type="datetime-local"> → ISO string in UTC. */
export function localInputToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00${APP_UTC_OFFSET}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const dateTimeFormat = new Intl.DateTimeFormat('tr-TR', {
  timeZone: APP_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** Splits rows by their start time relative to the request time: upcoming (soonest first) and past (latest first). */
export function splitByNow<T extends { starts_at: string }>(rows: readonly T[]): { upcoming: T[]; past: T[] } {
  const now = Date.now();
  const upcoming = rows
    .filter((row) => new Date(row.starts_at).getTime() > now)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = rows
    .filter((row) => new Date(row.starts_at).getTime() <= now)
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  return { upcoming, past };
}
