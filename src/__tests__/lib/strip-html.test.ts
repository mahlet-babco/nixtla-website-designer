import { describe, it, expect } from "vitest";
import { stripHtml, storyDescription } from "@/shared/lib/strip-html";

describe("stripHtml", () => {
  it("removes simple HTML tags", () => {
    expect(stripHtml("<p>Hello</p>")).toBe("Hello");
  });

  it("removes nested tags", () => {
    expect(stripHtml("<div><span>Nested</span></div>")).toBe("Nested");
  });

  it("removes self-closing tags", () => {
    expect(stripHtml("Before<br/>After")).toBe("BeforeAfter");
  });

  it("collapses whitespace", () => {
    expect(stripHtml("<p>  Multiple   spaces  </p>")).toBe("Multiple spaces");
  });

  it("trims leading/trailing whitespace", () => {
    expect(stripHtml("  <p>Trimmed</p>  ")).toBe("Trimmed");
  });

  it("handles empty string", () => {
    expect(stripHtml("")).toBe("");
  });

  it("handles string with no HTML", () => {
    expect(stripHtml("Plain text")).toBe("Plain text");
  });

  it("handles multiple tags in sequence", () => {
    expect(stripHtml("<b>Bold</b> and <i>italic</i>")).toBe("Bold and italic");
  });
});

describe("storyDescription", () => {
  it("extracts and strips first paragraph", () => {
    const story = {
      companyOverview: {
        paragraphs: ["<p>First <b>paragraph</b></p>", "<p>Second</p>"],
      },
    };
    expect(storyDescription(story)).toBe("First paragraph");
  });

  it("returns empty string when paragraphs array is empty", () => {
    const story = { companyOverview: { paragraphs: [] } };
    expect(storyDescription(story)).toBe("");
  });
});
