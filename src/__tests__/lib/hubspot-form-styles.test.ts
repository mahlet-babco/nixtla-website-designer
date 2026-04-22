import { describe, it, expect } from "vitest";
import {
  hubspotFormStyles,
  newsletterFormStyles,
} from "@/shared/lib/hubspot-form-styles";

describe("hubspotFormStyles", () => {
  it("exports a non-empty string", () => {
    expect(typeof hubspotFormStyles).toBe("string");
    expect(hubspotFormStyles.length).toBeGreaterThan(0);
  });

  it("contains the .custom-hubspot-form selector", () => {
    expect(hubspotFormStyles).toContain(".custom-hubspot-form");
  });

  it("contains !important declarations", () => {
    expect(hubspotFormStyles).toContain("!important");
  });

  it("contains label styles", () => {
    expect(hubspotFormStyles).toContain("label");
    expect(hubspotFormStyles).toContain("display: block");
  });

  it("contains input field selectors", () => {
    expect(hubspotFormStyles).toContain('input[type="email"]');
    expect(hubspotFormStyles).toContain('input[type="text"]');
    expect(hubspotFormStyles).toContain('input[type="tel"]');
    expect(hubspotFormStyles).toContain('input[type="number"]');
  });

  it("contains date input selectors", () => {
    expect(hubspotFormStyles).toContain(".hsfc-DateInput");
    expect(hubspotFormStyles).toContain('input[type="date"]');
  });

  it("contains focus styles", () => {
    expect(hubspotFormStyles).toContain(":focus");
  });

  it("contains autofill webkit styles", () => {
    expect(hubspotFormStyles).toContain(":-webkit-autofill");
  });

  it("contains submit button styles", () => {
    expect(hubspotFormStyles).toContain(".custom-submit-btn");
    expect(hubspotFormStyles).toContain('button[type="submit"]');
    expect(hubspotFormStyles).toContain('input[type="submit"]');
  });

  it("contains submit hover styles", () => {
    expect(hubspotFormStyles).toContain(":hover");
  });

  it("contains submit focus-visible styles", () => {
    expect(hubspotFormStyles).toContain(":focus-visible");
  });

  it("contains submit disabled styles", () => {
    expect(hubspotFormStyles).toContain(":disabled");
    expect(hubspotFormStyles).toContain("pointer-events: none");
  });

  it("contains textarea styles", () => {
    expect(hubspotFormStyles).toContain("textarea");
    expect(hubspotFormStyles).toContain("min-height");
  });

  it("contains select styles", () => {
    expect(hubspotFormStyles).toContain("select");
    expect(hubspotFormStyles).toContain("cursor: pointer");
  });

  it("contains dropdown (Editor 2.0) styles", () => {
    expect(hubspotFormStyles).toContain(".hsfc-DropdownInput__Caret");
    expect(hubspotFormStyles).toContain(".hsfc-DropdownOptions");
  });

  it("contains checkbox styles", () => {
    expect(hubspotFormStyles).toContain(".hsfc-CheckboxInput");
    expect(hubspotFormStyles).toContain('input[type="checkbox"]');
  });

  it("contains checkbox checked state", () => {
    expect(hubspotFormStyles).toContain(":checked");
  });

  it("contains error label styles", () => {
    expect(hubspotFormStyles).toContain(".hs-error-msg");
    expect(hubspotFormStyles).toContain("var(--destructive)");
  });

  it("contains Editor 2.0 error styles", () => {
    expect(hubspotFormStyles).toContain(".hsfc-ErrorAlert");
    expect(hubspotFormStyles).toContain("aria-invalid");
  });

  it("contains invalid field styles", () => {
    expect(hubspotFormStyles).toContain(".invalid");
  });

  it("contains GDPR / legal consent styles", () => {
    expect(hubspotFormStyles).toContain(".legal-consent-container");
  });

  it("contains rich text styles", () => {
    expect(hubspotFormStyles).toContain(".hsfc-RichText");
  });

  it("contains CSS variable overrides for errors", () => {
    expect(hubspotFormStyles).toContain("--hsf-erroralert__color");
    expect(hubspotFormStyles).toContain("--hsf-global__error-color");
  });

  it("contains background variable", () => {
    expect(hubspotFormStyles).toContain("var(--canvas)");
  });

  it("uses Supply font family", () => {
    expect(hubspotFormStyles).toContain("Supply");
  });

  it("uses NeueMontreal font family", () => {
    expect(hubspotFormStyles).toContain("NeueMontreal");
  });
});

describe("newsletterFormStyles", () => {
  it("exports a non-empty string", () => {
    expect(typeof newsletterFormStyles).toBe("string");
    expect(newsletterFormStyles.length).toBeGreaterThan(0);
  });

  it("contains the .newsletter-hubspot-form selector", () => {
    expect(newsletterFormStyles).toContain(".newsletter-hubspot-form");
  });

  it("does NOT contain the standard .custom-hubspot-form selector directly", () => {
    // The newsletter form uses .newsletter-hubspot-form (N prefix) not .custom-hubspot-form
    const lines = newsletterFormStyles
      .split("\n")
      .filter((l) => l.includes(".custom-hubspot-form"));
    expect(lines.length).toBe(0);
  });

  it("contains white color for newsletter text", () => {
    expect(newsletterFormStyles).toContain("#fff");
  });

  it("contains transparent background for inputs", () => {
    expect(newsletterFormStyles).toContain("background: transparent");
  });

  it("contains email and text input selectors", () => {
    expect(newsletterFormStyles).toContain('input[type="email"]');
    expect(newsletterFormStyles).toContain('input[type="text"]');
  });

  it("contains placeholder styles with white opacity", () => {
    expect(newsletterFormStyles).toContain("::placeholder");
    expect(newsletterFormStyles).toContain("rgba(255, 255, 255");
  });

  it("contains submit button styles with newsletter class", () => {
    expect(newsletterFormStyles).toContain(".newsletter-submit-btn");
    expect(newsletterFormStyles).toContain('input[type="submit"]');
  });

  it("contains submit hover state", () => {
    expect(newsletterFormStyles).toContain(":hover");
    expect(newsletterFormStyles).toContain(
      "background-color: rgba(255, 255, 255, 0.15)"
    );
  });

  it("contains submit focus-visible state", () => {
    expect(newsletterFormStyles).toContain(":focus-visible");
  });

  it("contains submit disabled state", () => {
    expect(newsletterFormStyles).toContain(":disabled");
    expect(newsletterFormStyles).toContain("pointer-events: none");
  });

  it("contains error styles", () => {
    expect(newsletterFormStyles).toContain(".hsfc-ErrorAlert");
    expect(newsletterFormStyles).toContain("var(--destructive)");
  });

  it("contains invalid field state", () => {
    expect(newsletterFormStyles).toContain("aria-invalid");
    expect(newsletterFormStyles).toContain(".invalid");
  });

  it("includes !important in declarations", () => {
    expect(newsletterFormStyles).toContain("!important");
  });

  it("uses Supply font", () => {
    expect(newsletterFormStyles).toContain("Supply");
  });

  it("has CSS variable overrides for error colors", () => {
    expect(newsletterFormStyles).toContain("--hsf-erroralert__color");
  });

  it("contains valid input filled state styles", () => {
    expect(newsletterFormStyles).toContain(":valid");
  });

  it("contains input focus state", () => {
    expect(newsletterFormStyles).toContain(":focus");
  });
});
