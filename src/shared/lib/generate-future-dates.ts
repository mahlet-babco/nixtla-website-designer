/**
 * Generates an array of future date strings starting from `lastDate`.
 *
 * Uses UTC methods consistently to avoid timezone-related off-by-one errors.
 * Supports sub-daily frequencies (T, H) which include the time component,
 * and daily/weekly/monthly/quarterly/yearly frequencies (date-only output).
 */
export function generateFutureDates(
  lastDate: string,
  freq: string,
  count: number
): string[] {
  const dates: string[] = [];
  const base = new Date(lastDate);

  for (let i = 1; i <= count; i++) {
    const d = new Date(base);
    const upper = freq.toUpperCase();

    // Use UTC methods consistently to avoid timezone-related off-by-one errors
    if (upper === "T") {
      d.setUTCMinutes(base.getUTCMinutes() + i);
    } else if (upper === "H") {
      d.setUTCHours(base.getUTCHours() + i);
    } else if (upper === "D") {
      d.setUTCDate(base.getUTCDate() + i);
    } else if (upper === "W") {
      d.setUTCDate(base.getUTCDate() + i * 7);
    } else if (upper === "MS" || upper === "M") {
      d.setUTCMonth(base.getUTCMonth() + i);
    } else if (upper === "QS" || upper === "Q") {
      d.setUTCMonth(base.getUTCMonth() + i * 3);
    } else if (upper === "YS" || upper === "Y") {
      d.setUTCFullYear(base.getUTCFullYear() + i);
    } else {
      d.setUTCDate(base.getUTCDate() + i);
    }

    // Include time component for sub-daily frequencies
    if (upper === "T" || upper === "H") {
      dates.push(d.toISOString().slice(0, 19));
    } else {
      dates.push(d.toISOString().slice(0, 10));
    }
  }
  return dates;
}
