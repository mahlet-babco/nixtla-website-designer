import fs from "fs";
import path from "path";

const read = (file: string) =>
  fs.readFileSync(path.join(process.cwd(), file), "utf-8");

const hasTracking = (file: string) => {
  const content = read(file);
  return content.includes("data-track-event") || content.includes("tracking=");
};

describe("Analytics coverage — key components must have data-track-event attributes", () => {
  const keyComponents: [string, string][] = [
    ["Navbar", "src/modules/layout/navbar.tsx"],
    ["Footer", "src/modules/layout/footer.tsx"],
    ["SuccessStories carousel", "src/modules/home/success-stories.tsx"],
    ["Pricing CTAs", "src/modules/pricing/pricing-cards.tsx"],
  ];

  test.each(keyComponents)("%s (%s)", (_, file) => {
    expect(hasTracking(file)).toBe(true);
  });
});

describe("Analytics coverage — error/404 tracking", () => {
  it("global-error.tsx captures errors", () => {
    expect(read("src/app/global-error.tsx")).toContain("captureError");
  });

  it("not-found.tsx includes NotFoundTracker", () => {
    expect(read("src/app/not-found.tsx")).toContain("NotFoundTracker");
  });

  it("NotFoundTracker tracks page_not_found", () => {
    expect(read("src/shared/components/tracker-metrics/not-found-tracker.tsx")).toContain(
      "page_not_found"
    );
  });
});

describe("Analytics coverage — layout mounts GlobalClickTracker", () => {
  it("layout.tsx includes GlobalClickTracker", () => {
    expect(read("src/app/layout.tsx")).toContain("GlobalClickTracker");
  });
});
