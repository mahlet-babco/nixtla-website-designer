import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SectionHeader from "@/shared/components/section-header/section-header";

describe("SectionHeader", () => {
  it("renders the title", () => {
    render(<SectionHeader title="Main Heading" />);
    expect(screen.getByText("Main Heading")).toBeInTheDocument();
  });

  it("renders eyebrow text when provided", () => {
    render(<SectionHeader eyebrow="Eyebrow Label" title="Main Heading" />);
    expect(screen.getByText("Eyebrow Label")).toBeInTheDocument();
    expect(screen.getByText("Main Heading")).toBeInTheDocument();
  });

  it("does not render eyebrow when not provided", () => {
    const { container } = render(<SectionHeader title="Main Heading" />);
    const eyebrowEl = container.querySelector(".eyebrow-sm");
    expect(eyebrowEl).toBeNull();
  });

  it("does not render title element when not provided", () => {
    render(<SectionHeader eyebrow="Only Eyebrow" />);
    expect(screen.getByText("Only Eyebrow")).toBeInTheDocument();
    const wrapper = screen.getByText("Only Eyebrow").parentElement;
    expect(wrapper?.querySelector("h2")).not.toBeInTheDocument();
  });

  // ── Semantic heading tag (`as` prop) ──

  it("renders as h2 by default", () => {
    render(<SectionHeader title="Default Heading" />);
    const heading = screen.getByText("Default Heading");
    expect(heading.tagName).toBe("H2");
  });

  it("renders with a custom heading tag via the as prop", () => {
    render(<SectionHeader title="Custom Heading" as="h3" />);
    const heading = screen.getByText("Custom Heading");
    expect(heading.tagName).toBe("H3");
  });

  it("renders description when provided", () => {
    render(
      <SectionHeader title="Title" description="A description paragraph" />
    );
    expect(screen.getByText("A description paragraph")).toBeInTheDocument();
  });

  it("aligns text center by default", () => {
    render(<SectionHeader title="Center Aligned" />);
    const wrapper = screen.getByText("Center Aligned").closest("div");
    expect(wrapper?.className).toContain("text-center");
  });

  it("centers text when center is true", () => {
    render(<SectionHeader title="Centered" center={true} />);
    const wrapper = screen.getByText("Centered").closest("div");
    expect(wrapper?.className).toContain("text-center");
  });
});
