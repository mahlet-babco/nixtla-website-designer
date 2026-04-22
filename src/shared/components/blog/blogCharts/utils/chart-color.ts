import colors from "tailwindcss/colors";
import { CHART_DEFAULTS } from "../config/chart-defaults";

export function resolveChartColor(color: string | undefined | null): string {
  if (!color) {
    return CHART_DEFAULTS.FALLBACK_COLOR;
  }

  if (color.startsWith("chart-")) {
    return `var(--${color})`;
  }

  if (color.includes("-")) {
    return parseTailwindColor(color);
  }

  if (
    color.startsWith("#") ||
    color.startsWith("rgb(") ||
    color.startsWith("rgba(") ||
    color.startsWith("var(")
  ) {
    return color;
  }

  return CHART_DEFAULTS.FALLBACK_COLOR;
}

function parseTailwindColor(colorClass: string): string {
  const colorMatch = colorClass.match(/(?:bg-|text-|border-)?(.+)-(\d+)/);

  if (!colorMatch) {
    return CHART_DEFAULTS.FALLBACK_COLOR;
  }

  const [, colorName, shade] = colorMatch;

  const colorMap = colors as unknown as Record<
    string,
    Record<string, string> | string
  >;
  const colorGroup = colorMap[colorName];
  if (typeof colorGroup === "object" && colorGroup !== null) {
    return colorGroup[shade] || CHART_DEFAULTS.FALLBACK_COLOR;
  }
  return CHART_DEFAULTS.FALLBACK_COLOR;
}
