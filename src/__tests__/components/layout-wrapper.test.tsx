import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock next/navigation
const mockPathname = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock child components to avoid their complex dependencies
vi.mock("@/modules/layout/navbar", () => ({
  default: () => <div data-testid="navbar">Navbar</div>,
}));

vi.mock("@/modules/layout/footer", () => ({
  default: () => <div data-testid="footer">Footer</div>,
}));

import LayoutWrapper from "@/modules/layout/layout-wrapper";

describe("LayoutWrapper", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows Navbar and Footer on marketing pages", () => {
    mockPathname.mockReturnValue("/");
    render(
      <LayoutWrapper>
        <div>Content</div>
      </LayoutWrapper>
    );
    expect(screen.getByTestId("navbar")).toBeInTheDocument();
    expect(screen.getByTestId("footer")).toBeInTheDocument();
  });

  it("shows Navbar and Footer on blog pages", () => {
    mockPathname.mockReturnValue("/blog/some-post");
    render(
      <LayoutWrapper>
        <div>Content</div>
      </LayoutWrapper>
    );
    expect(screen.getByTestId("navbar")).toBeInTheDocument();
    expect(screen.getByTestId("footer")).toBeInTheDocument();
  });

  it("shows Navbar and Footer on /documentation routes (docs pipeline disabled)", () => {
    mockPathname.mockReturnValue("/documentation/timegpt/quickstart");
    render(
      <LayoutWrapper>
        <div>Content</div>
      </LayoutWrapper>
    );
    // Docs pipeline is disabled — /documentation routes now return 404 with
    // standard nav/footer layout. See DOCS_PIPELINE.md to re-enable.
    expect(screen.getByTestId("navbar")).toBeInTheDocument();
    expect(screen.getByTestId("footer")).toBeInTheDocument();
  });

  it("hides Navbar and Footer on /dashboard routes", () => {
    mockPathname.mockReturnValue("/dashboard/api-keys");
    render(
      <LayoutWrapper>
        <div>Content</div>
      </LayoutWrapper>
    );
    expect(screen.queryByTestId("navbar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("footer")).not.toBeInTheDocument();
  });

  it("hides Navbar and Footer on /admin routes", () => {
    mockPathname.mockReturnValue("/admin/api-keys");
    render(
      <LayoutWrapper>
        <div>Content</div>
      </LayoutWrapper>
    );
    expect(screen.queryByTestId("navbar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("footer")).not.toBeInTheDocument();
  });

  it("always renders children content", () => {
    mockPathname.mockReturnValue("/dashboard");
    render(
      <LayoutWrapper>
        <div data-testid="child">Content</div>
      </LayoutWrapper>
    );
    expect(screen.getByTestId("child")).toBeInTheDocument();
  });
});
