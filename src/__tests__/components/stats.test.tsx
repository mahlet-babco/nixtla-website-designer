import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Stats from "@/modules/home/stats-section";

describe("Stats", () => {
  it("renders three statistics", () => {
    render(<Stats />);
    expect(screen.getByText(/50%/)).toBeInTheDocument();
    expect(screen.getByText(/85%/)).toBeInTheDocument();
    expect(screen.getByText(/200%/)).toBeInTheDocument();
  });

  it("renders descriptions for each stat", () => {
    render(<Stats />);
    expect(screen.getByText("Increase in accuracy")).toBeInTheDocument();
    expect(screen.getByText("Increase in efficiency")).toBeInTheDocument();
    expect(screen.getByText("Gains in time to value")).toBeInTheDocument();
  });

  it("renders the section header text", () => {
    render(<Stats />);
    expect(
      screen.getByText("Real outcomes delivered to customers")
    ).toBeInTheDocument();
  });
});
