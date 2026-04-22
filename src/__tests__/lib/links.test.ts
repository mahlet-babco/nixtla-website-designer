import { describe, it, expect } from "vitest";
import { links, getDashboardLink } from "@/shared/lib/links";

describe("links", () => {
  it("has a meeting link", () => {
    expect(links.meeting).toBe("/book-a-call");
  });

  it("has a dashboard link pointing to book-a-free-trial with utm_source", () => {
    expect(links.dashboard).toBe("/book-a-free-trial?utm_source=nixtla.io");
  });

  it("getDashboardLink returns base link for root path", () => {
    expect(getDashboardLink("/")).toBe(
      "/book-a-free-trial?utm_source=nixtla.io"
    );
  });

  it("getDashboardLink appends utm_campaign with the given pathname", () => {
    expect(getDashboardLink("/ecosystem")).toBe(
      "/book-a-free-trial?utm_source=nixtla.io&utm_campaign=%2Fecosystem"
    );
  });

  it("has a freeTrial link", () => {
    expect(links.freeTrial).toBe("/free-trial");
  });
});
