import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/shared/lib/analytics", () => ({
  track: vi.fn(),
}));

import PricingBillingPage from "@/app/dashboard/pricing-billing/page";

describe("PricingBillingPage", () => {
  it("renders the page title 'Pricing & Billing'", () => {
    render(<PricingBillingPage />);
    expect(screen.getByText("Pricing & Billing")).toBeInTheDocument();
  });

  it("renders the Enterprise card title and subtitle", () => {
    render(<PricingBillingPage />);
    expect(screen.getByText("Enterprise")).toBeInTheDocument();
    expect(screen.getByText("Contact us for Pricing")).toBeInTheDocument();
  });

  it("renders all enterprise feature items", () => {
    render(<PricingBillingPage />);
    expect(
      screen.getByText("Customizable levels of API calls")
    ).toBeInTheDocument();
    expect(screen.getByText("Customizable user limits")).toBeInTheDocument();
    expect(
      screen.getByText("Access to enterprise features and support")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Self-hosted options available")
    ).toBeInTheDocument();
  });

  it("renders a 'Schedule a Meeting' link pointing to HubSpot", () => {
    render(<PricingBillingPage />);
    const link = screen.getByRole("link", { name: /schedule a meeting/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute(
      "href",
      expect.stringContaining("meetings.hubspot.com")
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("Schedule a Meeting link includes utm_source=dashboard", () => {
    render(<PricingBillingPage />);
    const link = screen.getByRole("link", { name: /schedule a meeting/i });
    expect(link.getAttribute("href")).toContain("utm_source=dashboard");
  });
});
