import { describe, it, expect, beforeAll } from "vitest";
import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import SectionHeader from "@/shared/components/section-header/section-header";
import SectionWrapper from "@/shared/components/section-wrapper/section-wrapper";

// Extend vitest's expect with jest-axe matchers
expect.extend(toHaveNoViolations);

describe("Accessibility: SectionHeader", () => {
  it("has no a11y violations with title only", async () => {
    const { container } = render(<SectionHeader title="Test Heading" />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("has no a11y violations with eyebrow and description", async () => {
    const { container } = render(
      <SectionHeader
        eyebrow="Category"
        title="Section Title"
        description="A helpful description of this section."
      />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("has no a11y violations with h1 heading", async () => {
    const { container } = render(
      <SectionHeader as="h1" title="Page Title" />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("has no a11y violations when centered", async () => {
    const { container } = render(
      <SectionHeader title="Centered Heading" center={true} />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

describe("Accessibility: SectionWrapper", () => {
  it("has no a11y violations with children", async () => {
    const { container } = render(
      <SectionWrapper>
        <p>Section content</p>
      </SectionWrapper>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("has no a11y violations with id attribute", async () => {
    const { container } = render(
      <SectionWrapper id="features">
        <p>Feature content</p>
      </SectionWrapper>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("has no a11y violations in compact mode", async () => {
    const { container } = render(
      <SectionWrapper compact>
        <p>Compact content</p>
      </SectionWrapper>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});


describe("Accessibility: composed layout", () => {
  it("has no a11y violations for a typical page section", async () => {
    const { container } = render(
      <SectionWrapper id="about">
        <SectionHeader
          eyebrow="About Us"
          title="Who We Are"
          description="We build forecasting tools for the modern enterprise."
        />
        <div role="list">
          {["Feature One", "Feature Two", "Feature Three"].map((f) => (
            <div key={f} role="listitem">
              {f}
            </div>
          ))}
        </div>
      </SectionWrapper>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
