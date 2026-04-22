/** Format a numeric limit as a compact string (e.g. 1500 → "2K", 2_500_000 → "2.5M"). */
export function formatLimit(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}
