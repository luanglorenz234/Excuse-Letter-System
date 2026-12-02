/**
 * Manila time for the rules. The rules read "today" and "this year" in local
 * time (src/core/dates.ts), as the app on an office PC does, but Cloud
 * Functions run in UTC, eight hours behind. Before 8 am in Manila the server
 * would then take yesterday as today: the 7-day limit would allow 8 days back,
 * and a letter approved early on January 1 would get last year's reference
 * number.
 *
 * Imported first in index.ts, so it is set before anything reads the time.
 * Node reads TZ again whenever it changes.
 */
export const TIME_ZONE = 'Asia/Manila';

process.env.TZ = TIME_ZONE;
