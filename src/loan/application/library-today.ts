export const LIBRARY_TIME_ZONE = 'America/Sao_Paulo';

/** UTC midnight of the current calendar date in the library timezone (same shape Prisma returns for `@db.Date`). */
export function libraryToday(now = new Date()): Date {
  // en-CA formats as YYYY-MM-DD
  return new Date(
    now.toLocaleDateString('en-CA', { timeZone: LIBRARY_TIME_ZONE }) +
      'T00:00:00Z',
  );
}
