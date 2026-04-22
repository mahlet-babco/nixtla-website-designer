export const parseNumberLike = (value: unknown): number | null => {
  if (value == null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[$,\s]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
};

export const formatCompactCurrency = (
  value: unknown,
  { currency = "USD" } = {}
): string => {
  const n = parseNumberLike(value);
  if (n == null) return (value as string) ?? "";
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    compactDisplay: "short",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(n);
  // Normalize output across runtimes (Node vs browser) to avoid hydration mismatches
  // like "$10.0M" vs "$10M".
  return formatted.replace(/(\d)\.0(?=[a-zA-Z])/g, "$1");
};
