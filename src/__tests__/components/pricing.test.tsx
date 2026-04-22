import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/image", () => ({
  default: (props: any) => <img {...props} />,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: any) => <a href={href}>{children}</a>,
}));

import Pricing from "@/modules/home/pricing-section";

describe("Pricing", () => {
  it("renders both Free and Enterprise tiers", () => {
    render(<Pricing />);
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("Enterprise")).toBeInTheDocument();
  });

  it("renders the Free Forever badge", () => {
    render(<Pricing />);
    expect(screen.getByText("Free Forever")).toBeInTheDocument();
  });

  it("renders Free tier features", () => {
    render(<Pricing />);
    expect(screen.getByText("StatsForecast")).toBeInTheDocument();
    expect(screen.getByText("MLForecast")).toBeInTheDocument();
    expect(screen.getByText("NeuralForecast")).toBeInTheDocument();
    expect(screen.getByText("HierarchicalForecast")).toBeInTheDocument();
    expect(screen.getByText("UtilsForecast")).toBeInTheDocument();
    expect(screen.getByText("CoreForecast")).toBeInTheDocument();
  });

  it("renders Enterprise tier features", () => {
    render(<Pricing />);
    expect(screen.getByText("Premium Models and Updates")).toBeInTheDocument();
    expect(screen.getByText("Fine-tuned on your data")).toBeInTheDocument();
    expect(screen.getByText("State-of-the-art accuracy")).toBeInTheDocument();
    expect(screen.getByText("Scalability and performance")).toBeInTheDocument();
    expect(screen.getByText("Enterprise-level security")).toBeInTheDocument();
    expect(screen.getByText("SLAs and dedicated support")).toBeInTheDocument();
  });

  it("renders CTA buttons", () => {
    render(<Pricing />);
    expect(screen.getByText("View on Github")).toBeInTheDocument();
    expect(screen.getByText("Book a Call")).toBeInTheDocument();
  });

  it("renders section header with eyebrow and text", () => {
    render(<Pricing />);
    expect(screen.getByText("Pricing Options")).toBeInTheDocument();
    expect(screen.getByText("A solution for everyone")).toBeInTheDocument();
  });

  it("renders tier descriptions", () => {
    render(<Pricing />);
    expect(screen.getByText("Build your own pipelines")).toBeInTheDocument();
    expect(
      screen.getByText("Best-in-class forecasting for your business.")
    ).toBeInTheDocument();
  });
});
