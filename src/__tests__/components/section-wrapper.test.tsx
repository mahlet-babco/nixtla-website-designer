import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SectionWrapper from "@/shared/components/section-wrapper/section-wrapper";

describe("SectionWrapper", () => {
  it("renders children", () => {
    render(<SectionWrapper>Section content</SectionWrapper>);
    expect(screen.getByText("Section content")).toBeInTheDocument();
  });

  it("renders a section element", () => {
    const { container } = render(<SectionWrapper>Content</SectionWrapper>);
    const section = container.querySelector("section");
    expect(section).toBeInTheDocument();
  });

  it("applies standard spacing classes by default", () => {
    const { container } = render(<SectionWrapper>Content</SectionWrapper>);
    const section = container.querySelector("section");
    expect(section?.className).toContain("py-10");
  });

  it("applies compact spacing classes when compact is true", () => {
    const { container } = render(
      <SectionWrapper compact>Content</SectionWrapper>
    );
    const section = container.querySelector("section");
    expect(section?.className).toContain("py-6");
    // compact goes up to lg:py-10 but NOT xl:py-20 (which is standard-only)
    expect(section?.className).not.toContain("xl:py-20");
  });

  it("applies inner-padding utility class", () => {
    const { container } = render(<SectionWrapper>Content</SectionWrapper>);
    const section = container.querySelector("section");
    expect(section?.className).toContain("inner-padding");
  });

  it("applies relative and w-full classes", () => {
    const { container } = render(<SectionWrapper>Content</SectionWrapper>);
    const section = container.querySelector("section");
    expect(section?.className).toContain("relative");
    expect(section?.className).toContain("w-full");
  });

  it("sets id attribute when provided", () => {
    const { container } = render(
      <SectionWrapper id="my-section">Content</SectionWrapper>
    );
    const section = container.querySelector("section");
    expect(section?.id).toBe("my-section");
  });

  it("does not set id attribute when not provided", () => {
    const { container } = render(<SectionWrapper>Content</SectionWrapper>);
    const section = container.querySelector("section");
    expect(section?.hasAttribute("id")).toBe(false);
  });

  it("applies custom className", () => {
    const { container } = render(
      <SectionWrapper className="custom-section">Content</SectionWrapper>
    );
    const section = container.querySelector("section");
    expect(section?.className).toContain("custom-section");
  });

  it("merges custom className with default classes", () => {
    const { container } = render(
      <SectionWrapper className="bg-surface">Content</SectionWrapper>
    );
    const section = container.querySelector("section");
    expect(section?.className).toContain("relative");
    expect(section?.className).toContain("w-full");
    expect(section?.className).toContain("bg-surface");
  });

  it("compact variant does not apply xl:py-20 class", () => {
    const { container } = render(
      <SectionWrapper compact>Content</SectionWrapper>
    );
    const section = container.querySelector("section");
    expect(section?.className).not.toContain("xl:py-20");
  });

  it("standard variant applies xl:py-20 class", () => {
    const { container } = render(<SectionWrapper>Content</SectionWrapper>);
    const section = container.querySelector("section");
    expect(section?.className).toContain("xl:py-20");
  });
});
