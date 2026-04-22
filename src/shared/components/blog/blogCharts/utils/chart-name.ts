import { toTitleCase } from "@/shared/utils/slugify";

export function generateSeriesName(
  column: string | { high: string; low: string },
  customName?: string
): string {
  if (customName) {
    return customName;
  }

  if (typeof column === "object" && column.high && column.low) {
    const baseName = column.low.replace(/(Low|High|_low|_high)$/i, "");
    return toTitleCase(baseName);
  }

  return toTitleCase(column as string);
}
