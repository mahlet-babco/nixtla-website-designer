import { describe, it, expect } from "vitest";
import {
  LIBRARIES,
  pagePathToSlug,
  pagePathToLabel,
  getLibraryNavGroups,
  type NavGroup,
  type TimegptNav,
  type DocsNav,
} from "@/shared/lib/docs-navigation";

describe("docs-navigation", () => {
  describe("LIBRARIES", () => {
    it("has timegpt as the first library", () => {
      expect(LIBRARIES[0].id).toBe("timegpt");
      expect(LIBRARIES[0].label).toBe("TimeGPT");
    });

    it("has unique IDs for each library", () => {
      const ids = LIBRARIES.map((lib) => lib.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("contains expected libraries", () => {
      const ids = LIBRARIES.map((lib) => lib.id);
      expect(ids).toContain("timegpt");
      expect(ids).toContain("statsforecast");
      expect(ids).toContain("mlforecast");
      expect(ids).toContain("neuralforecast");
    });

    it("all libraries have required fields", () => {
      for (const lib of LIBRARIES) {
        expect(lib.id).toBeTruthy();
        expect(lib.label).toBeTruthy();
        expect(lib.basePath).toBeTruthy();
        expect(lib.navKey).toBeTruthy();
      }
    });
  });

  describe("pagePathToSlug", () => {
    it("removes leading slash", () => {
      expect(pagePathToSlug("/forecasting/quickstart")).toBe(
        "forecasting/quickstart"
      );
    });

    it("removes .html extension", () => {
      expect(pagePathToSlug("forecasting/quickstart.html")).toBe(
        "forecasting/quickstart"
      );
    });

    it("handles path without leading slash or extension", () => {
      expect(pagePathToSlug("forecasting/quickstart")).toBe(
        "forecasting/quickstart"
      );
    });

    it("handles deeply nested paths", () => {
      expect(pagePathToSlug("/a/b/c/d/e")).toBe("a/b/c/d/e");
    });

    it("handles simple filename", () => {
      expect(pagePathToSlug("index")).toBe("index");
    });
  });

  describe("pagePathToLabel", () => {
    it("converts underscores to spaces and capitalizes", () => {
      expect(pagePathToLabel("timegpt_quickstart")).toBe("Timegpt Quickstart");
    });

    it("converts hyphens to spaces and capitalizes", () => {
      expect(pagePathToLabel("quick-start")).toBe("Quick Start");
    });

    it("uses last part of path as label", () => {
      expect(pagePathToLabel("forecasting/timegpt_quickstart")).toBe(
        "Timegpt Quickstart"
      );
    });

    it("removes .html extension", () => {
      expect(pagePathToLabel("page.html")).toBe("Page");
    });

    it("removes .mdx extension", () => {
      expect(pagePathToLabel("page.mdx")).toBe("Page");
    });
  });

  describe("getLibraryNavGroups", () => {
    const mockTimegptNav: TimegptNav = {
      groups: [{ group: "Getting Started", pages: ["quickstart", "intro"] }],
    };

    const mockDocsNav: DocsNav = {
      anchors: [
        {
          anchor: "StatsForecast",
          groups: [
            {
              group: "Models",
              pages: ["statsforecast/models/arima"],
            },
          ],
        },
        {
          anchor: "MLForecast",
          groups: [
            {
              group: "Guides",
              pages: ["mlforecast/guides/getting_started"],
            },
          ],
        },
      ],
    };

    it("returns timegpt groups from timegptNav", () => {
      const lib = LIBRARIES.find((l) => l.id === "timegpt")!;
      const groups = getLibraryNavGroups(lib, mockTimegptNav, mockDocsNav);
      expect(groups).toHaveLength(1);
      expect(groups[0].group).toBe("Getting Started");
    });

    it("returns empty array for timegpt when timegptNav is null", () => {
      const lib = LIBRARIES.find((l) => l.id === "timegpt")!;
      const groups = getLibraryNavGroups(lib, null, mockDocsNav);
      expect(groups).toEqual([]);
    });

    it("returns groups from docsNav for non-timegpt libraries", () => {
      const lib = LIBRARIES.find((l) => l.id === "statsforecast")!;
      const groups = getLibraryNavGroups(lib, mockTimegptNav, mockDocsNav);
      expect(groups).toHaveLength(1);
      expect(groups[0].group).toBe("Models");
    });

    it("returns empty array when anchor not found", () => {
      const lib = LIBRARIES.find((l) => l.id === "neuralforecast")!;
      const groups = getLibraryNavGroups(lib, mockTimegptNav, mockDocsNav);
      expect(groups).toEqual([]);
    });

    it("returns empty array when docsNav is null for non-timegpt", () => {
      const lib = LIBRARIES.find((l) => l.id === "statsforecast")!;
      const groups = getLibraryNavGroups(lib, mockTimegptNav, null);
      expect(groups).toEqual([]);
    });

    it("returns empty array when timegptNav has no groups property", () => {
      const lib = LIBRARIES.find((l) => l.id === "timegpt")!;
      const navWithoutGroups = {} as TimegptNav;
      const groups = getLibraryNavGroups(lib, navWithoutGroups, mockDocsNav);
      expect(groups).toEqual([]);
    });
  });
});
