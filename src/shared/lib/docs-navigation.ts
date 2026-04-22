/**
 * Types and utilities for documentation navigation.
 * Handles the Mintlify-style navigation format from docs.json / nav.json.
 */

export interface NavGroup {
  group: string;
  pages: (string | NavGroup)[];
}

export interface NavAnchor {
  anchor: string;
  icon?: string;
  href?: string;
  groups?: NavGroup[];
}

export interface TimegptNav {
  groups: NavGroup[];
}

export interface DocsNav {
  anchors: NavAnchor[];
}

interface LibraryConfig {
  id: string;
  label: string;
  basePath: string; // path under /public/github/nixtla/
  navKey: string; // key in nav structure
}

export const LIBRARIES: LibraryConfig[] = [
  {
    id: "timegpt",
    label: "TimeGPT",
    basePath: "timegpt-docs",
    navKey: "timegpt",
  },
  {
    id: "statsforecast",
    label: "StatsForecast",
    basePath: "docs/statsforecast",
    navKey: "statsforecast",
  },
  {
    id: "mlforecast",
    label: "MLForecast",
    basePath: "docs/mlforecast",
    navKey: "mlforecast",
  },
  {
    id: "neuralforecast",
    label: "NeuralForecast",
    basePath: "docs/neuralforecast",
    navKey: "neuralforecast",
  },
  {
    id: "hierarchicalforecast",
    label: "HierarchicalForecast",
    basePath: "docs/hierarchicalforecast",
    navKey: "hierarchicalforecast",
  },
  {
    id: "coreforecast",
    label: "CoreForecast",
    basePath: "docs/coreforecast",
    navKey: "coreforecast",
  },
  {
    id: "datasetsforecast",
    label: "DatasetsForecast",
    basePath: "docs/datasetsforecast",
    navKey: "datasetsforecast",
  },
  {
    id: "utilsforecast",
    label: "UtilsForecast",
    basePath: "docs/utilsforecast",
    navKey: "utilsforecast",
  },
];

/** Convert a nav page path to a URL-friendly slug */
export function pagePathToSlug(pagePath: string): string {
  // Remove leading slash and .html extension
  let slug = pagePath.replace(/^\//, "").replace(/\.html$/, "");
  // Remove .html.mdx -> just use the name
  slug = slug.replace(/\.html$/, "");
  return slug;
}

/** Convert a page path to a display label */
export function pagePathToLabel(pagePath: string): string {
  const parts = pagePath.split("/");
  const filename = parts[parts.length - 1];
  return filename
    .replace(/\.html$/, "")
    .replace(/\.mdx$/, "")
    .replace(/_/g, " ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Get navigation groups for a specific library from the nav.json data */
export function getLibraryNavGroups(
  library: LibraryConfig,
  timegptNav: TimegptNav | null,
  docsNav: DocsNav | null
): NavGroup[] {
  if (library.id === "timegpt" && timegptNav) {
    return timegptNav.groups || [];
  }

  if (docsNav?.anchors) {
    const anchor = docsNav.anchors.find(
      (a) => a.anchor.toLowerCase().replace(/\s/g, "") === library.navKey
    );
    if (anchor?.groups) {
      return anchor.groups;
    }
  }

  return [];
}
