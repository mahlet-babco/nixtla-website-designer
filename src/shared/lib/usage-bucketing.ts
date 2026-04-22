export type UsagePeriod = "hourly" | "daily" | "weekly" | "monthly" | "yearly";

/** Return the ISO week number for a date (Mon–Sun weeks). */
export function getISOWeekKey(d: Date): string {
  // Clone to avoid mutation
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  // Set to nearest Thursday: current date + 4 - current day number (Mon=1, Sun=7)
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/** Return the bucket key for a given timestamp based on the period granularity. */
export function getBucketKey(isoTimestamp: string, period: UsagePeriod): string {
  const d = new Date(isoTimestamp);
  switch (period) {
    case "hourly":
      // Bucket by hour (UTC): "YYYY-MM-DDTHH:00"
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}T${String(d.getUTCHours()).padStart(2, "0")}:00`;
    case "daily":
      // Bucket by day: "YYYY-MM-DD"
      return d.toISOString().split("T")[0];
    case "weekly":
      // Bucket by ISO week: "YYYY-Www"
      return getISOWeekKey(d);
    case "monthly":
      // Bucket by month: "YYYY-MM"
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    case "yearly":
      // Bucket by year: "YYYY"
      return `${d.getUTCFullYear()}`;
  }
}

/** Generate all bucket keys with 0 counts to fill gaps in the chart. */
export function generateAllBuckets(period: UsagePeriod, now = new Date()): string[] {
  const buckets: string[] = [];

  switch (period) {
    case "hourly": {
      // Hours of today so far (UTC to match getBucketKey which uses getUTC*)
      const year = now.getUTCFullYear();
      const month = String(now.getUTCMonth() + 1).padStart(2, "0");
      const day = String(now.getUTCDate()).padStart(2, "0");
      for (let h = 0; h <= now.getUTCHours(); h++) {
        buckets.push(`${year}-${month}-${day}T${String(h).padStart(2, "0")}:00`);
      }
      break;
    }
    case "daily": {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        buckets.push(d.toISOString().split("T")[0]);
      }
      break;
    }
    case "weekly": {
      // Last 12 weeks — use a Set to deduplicate, then walk back by 7-day
      // steps until we have 12 unique ISO weeks.
      const seen = new Set<string>();
      const d = new Date(now);
      while (seen.size < 12) {
        seen.add(getISOWeekKey(d));
        d.setDate(d.getDate() - 7);
      }
      buckets.push(...Array.from(seen).sort());
      break;
    }
    case "monthly": {
      // Last 12 months
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        buckets.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
      }
      break;
    }
    case "yearly": {
      // Last 5 years including current
      for (let y = now.getFullYear() - 4; y <= now.getFullYear(); y++) {
        buckets.push(`${y}`);
      }
      break;
    }
  }

  return buckets;
}

/** Return the start date for a given period. */
export function getStartDate(period: UsagePeriod): Date {
  const now = new Date();
  switch (period) {
    case "hourly":
      // Today at midnight UTC
      return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    case "daily": {
      const d = new Date(now);
      d.setDate(now.getDate() - 7);
      return d;
    }
    case "weekly": {
      const d = new Date(now);
      d.setDate(now.getDate() - 84);
      return d;
    }
    case "monthly": {
      const d = new Date(now);
      d.setMonth(now.getMonth() - 12);
      return d;
    }
    case "yearly": {
      return new Date(now.getFullYear() - 4, 0, 1);
    }
  }
}
