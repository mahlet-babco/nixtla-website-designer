const NIXTLA_PACKAGES = [
  "statsforecast",
  "nixtla",
  "mlforecast",
  "neuralforecast",
  "hierarchicalforecast",
  "tsfeatures",
];

const FALLBACK_DOWNLOADS = 52; // millions

/** Parse pepy.tech badge text like "33M" → 33_000_000, "500k" → 500_000 */
function parseBadgeValue(text: string): number {
  const clean = text.trim().toLowerCase();
  const match = clean.match(/^([0-9.]+)([km]?)$/);
  // istanbul ignore next -- SVG regex pre-filters to digit-starting strings
  if (!match) return 0;
  const num = parseFloat(match[1]);
  if (match[2] === "m") return Math.round(num * 1_000_000);
  if (match[2] === "k") return Math.round(num * 1_000);
  return Math.round(num);
}

export async function getTotalDownloads() {
  try {
    const results = await Promise.allSettled(
      NIXTLA_PACKAGES.map(async (pkg) => {
        const res = await fetch(
          `https://pepy.tech/badge/${pkg}`,
          { next: { revalidate: 86400 } } // ISR: revalidate once per day
        );
        if (!res?.ok) return 0;
        const svg = await res.text();
        // Extract the last number-like text node from the SVG badge
        const matches = svg.match(/>([0-9][0-9kKmM.]*)</g);
        if (!matches?.length) return 0;
        const last = matches[matches.length - 1].slice(1, -1);
        return parseBadgeValue(last);
      })
    );

    const total = results.reduce((sum, result) => {
      return sum + (result.status === "fulfilled" ? result.value : 0);
    }, 0);

    const millions = Math.floor(total / 1_000_000);
    return millions > 0 ? millions : FALLBACK_DOWNLOADS;
  } catch {
    return FALLBACK_DOWNLOADS;
  }
}
