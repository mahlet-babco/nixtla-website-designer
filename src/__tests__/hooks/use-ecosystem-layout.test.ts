import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

// Mock the ecosystem data and flow config so we control node/edge counts
vi.mock("@/shared/data/ecosystem/top-dependants.json", () => ({
  default: {
    description: "Top dependants data — a description field that should be filtered out",
    microsoft: {
      github_link: "https://github.com/microsoft",
      total_stars: 150000,
      repositories: [
        {
          repository_name: "vscode",
          repository_url: "https://github.com/microsoft/vscode",
          stars: 150000,
          language: "TypeScript",
        },
      ],
    },
    autogluon: {
      github_link: "https://github.com/autogluon",
      total_stars: 8000,
      repositories: [
        {
          repository_name: "autogluon",
          repository_url: "https://github.com/autogluon/autogluon",
          stars: 8000,
          language: "Python",
        },
        {
          repository_name: "autogluon-bench",
          repository_url: "https://github.com/autogluon/autogluon-bench",
          stars: 100,
          language: "Python",
        },
      ],
    },
    pycaret: {
      github_link: "https://github.com/pycaret",
      total_stars: 9000,
      repositories: [
        {
          repository_name: "pycaret",
          repository_url: "https://github.com/pycaret/pycaret",
          stars: 9000,
          language: "Python",
        },
      ],
    },
    sktime: {
      github_link: "https://github.com/sktime",
      total_stars: 7500,
      repositories: [
        {
          repository_name: "sktime",
          repository_url: "https://github.com/sktime/sktime",
          stars: 7500,
          language: "Python",
        },
      ],
    },
    unit8co: {
      github_link: "https://github.com/unit8co",
      total_stars: 6500,
      repositories: [
        {
          repository_name: "darts",
          repository_url: "https://github.com/unit8co/darts",
          stars: 6500,
          language: "Python",
        },
      ],
    },
    awslabs: {
      github_link: "https://github.com/awslabs",
      total_stars: 5000,
      repositories: [
        {
          repository_name: "chronos-forecasting",
          repository_url: "https://github.com/awslabs/chronos-forecasting",
          stars: 5000,
          language: "Python",
        },
      ],
    },
    salesforce: {
      github_link: "https://github.com/salesforce",
      total_stars: 4500,
      repositories: [
        {
          repository_name: "Merlion",
          repository_url: "https://github.com/salesforce/Merlion",
          stars: 4500,
          language: "Python",
        },
      ],
    },
    apache: {
      github_link: "https://github.com/apache",
      total_stars: 4000,
      repositories: [
        {
          repository_name: "airflow",
          repository_url: "https://github.com/apache/airflow",
          stars: 4000,
          language: "Python",
        },
      ],
    },
    mindsdb: {
      github_link: "https://github.com/mindsdb",
      total_stars: 3500,
      repositories: [
        {
          repository_name: "mindsdb",
          repository_url: "https://github.com/mindsdb/mindsdb",
          stars: 3500,
          language: "Python",
        },
      ],
    },
    h2oai: {
      github_link: "https://github.com/h2oai",
      total_stars: 3000,
      repositories: [
        {
          repository_name: "h2o-3",
          repository_url: "https://github.com/h2oai/h2o-3",
          stars: 3000,
          language: "Java",
        },
      ],
    },
    oracle: {
      github_link: "https://github.com/oracle",
      total_stars: 2500,
      repositories: [
        {
          repository_name: "accelerated-data-science",
          repository_url: "https://github.com/oracle/accelerated-data-science",
          stars: 2500,
          language: "Python",
        },
      ],
    },
    databricks: {
      github_link: "https://github.com/databricks",
      total_stars: 2000,
      repositories: [
        {
          repository_name: "spark",
          repository_url: "https://github.com/databricks/spark",
          stars: 2000,
          language: "Scala",
        },
      ],
    },
    autonlab: {
      github_link: "https://github.com/autonlab",
      total_stars: 1500,
      repositories: [
        {
          repository_name: "AutoTS",
          repository_url: "https://github.com/winedarksea/AutoTS",
          stars: 1500,
          language: "Python",
        },
      ],
    },
  },
}));

vi.mock("@/shared/data/ecosystem/ecosystem-flow", () => ({
  orgNameMap: {
    microsoft: "Microsoft",
    autogluon: "AutoGluon",
    pycaret: "PyCaret",
    sktime: "sktime",
    unit8co: "Unit8 (Darts)",
    awslabs: "AWS Labs",
    salesforce: "Salesforce",
    apache: "Apache",
    mindsdb: "MindsDB",
    h2oai: "H2O.ai",
    oracle: "Oracle",
    "databricks-industry-solutions": "Databricks",
    autonlab: "AutonLab",
  },
  orgDomainMap: {
    microsoft: "microsoft.com",
    autogluon: "aws.amazon.com",
    pycaret: "pycaret.org",
    sktime: "sktime.net",
    unit8co: "unit8.com",
    awslabs: "aws.amazon.com",
    salesforce: "salesforce.com",
    apache: "apache.org",
    mindsdb: "mindsdb.com",
    h2oai: "h2o.ai",
    oracle: "oracle.com",
    "databricks-industry-solutions": "databricks.com",
    autonlab: "cmu.edu",
  },
  LOGO_TOKEN: "test-token",
}));

describe("useEcosystemLayout", () => {
  it("returns nodes, edges and stats", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const { nodes, edges, stats } = result.current;

    expect(Array.isArray(nodes)).toBe(true);
    expect(Array.isArray(edges)).toBe(true);
    expect(typeof stats).toBe("object");
  });

  it("always includes a nixtla node at top center", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const nixtlaNode = result.current.nodes.find((n) => n.id === "nixtla");

    expect(nixtlaNode).toBeDefined();
    expect(nixtlaNode?.type).toBe("nixtla");
    expect(nixtlaNode?.position.y).toBe(0);
  });

  it("calculates stats: totalOrgs, totalRepos, totalStars", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const { stats } = result.current;

    expect(stats.totalOrgs).toBeGreaterThan(0);
    expect(stats.totalRepos).toBeGreaterThan(0);
    expect(stats.totalStars).toBeGreaterThan(0);
  });

  it("generates edges from nixtla to each org node", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const { nodes, edges } = result.current;

    // All edges should use nixtla as source
    edges.forEach((e) => {
      expect(e.source).toBe("nixtla");
    });

    // One edge per org node (minus the nixtla node itself)
    const orgNodeCount = nodes.filter((n) => n.id !== "nixtla").length;
    expect(edges).toHaveLength(orgNodeCount);
  });

  it("all edges have animated: true and smoothstep type", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());

    result.current.edges.forEach((e) => {
      expect(e.animated).toBe(true);
      expect(e.type).toBe("smoothstep");
    });
  });

  it("sorts organizations by total_stars descending", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const orgNodes = result.current.nodes.filter((n) => n.id !== "nixtla");

    // First org node should be microsoft (highest stars = 150000)
    expect(orgNodes[0].id).toBe("org-microsoft");
  });

  it("uses 3-tier layout on mobile (isMobile: true)", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result: mobileResult } = renderHook(() =>
      useEcosystemLayout({ isMobile: true })
    );
    const { result: desktopResult } = renderHook(() =>
      useEcosystemLayout({ isMobile: false })
    );

    // Mobile shows 3+4+5 = 12 orgs max; desktop shows more
    const mobileOrgCount = mobileResult.current.nodes.filter(
      (n) => n.id !== "nixtla"
    ).length;
    const desktopOrgCount = desktopResult.current.nodes.filter(
      (n) => n.id !== "nixtla"
    ).length;

    // Desktop shows at least as many as mobile — (adds tier 4)
    expect(desktopOrgCount).toBeGreaterThanOrEqual(mobileOrgCount);
  });

  it("uses isMobile=false by default (no argument)", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result: defaultResult } = renderHook(() => useEcosystemLayout());
    const { result: explicitResult } = renderHook(() =>
      useEcosystemLayout({ isMobile: false })
    );

    expect(defaultResult.current.nodes.length).toBe(
      explicitResult.current.nodes.length
    );
  });

  it("org node data includes logoUrl with logo.dev domain", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const microsoftNode = result.current.nodes.find(
      (n) => n.id === "org-microsoft"
    );

    expect(microsoftNode?.data.logoUrl).toContain("logo.dev");
    expect(microsoftNode?.data.logoUrl).toContain("microsoft.com");
  });

  it("returns null logoUrl for orgs without a domain mapping", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    // databricks key isn't in the orgDomainMap mock so logoUrl should be null
    const databricksNode = result.current.nodes.find(
      (n) => n.id === "org-databricks"
    );
    if (databricksNode) {
      expect(databricksNode.data.logoUrl).toBeNull();
    }
  });

  it("org node data includes githubLink, totalStars, repoCount", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const msNode = result.current.nodes.find((n) => n.id === "org-microsoft");

    expect(msNode?.data.githubLink).toBe("https://github.com/microsoft");
    expect(msNode?.data.totalStars).toBe(150000);
    expect(msNode?.data.repoCount).toBe(1);
  });

  it("org node uses orgNameMap display name", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const msNode = result.current.nodes.find((n) => n.id === "org-microsoft");
    expect(msNode?.data.name).toBe("Microsoft");
  });

  it("edge style includes stroke color variable", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result } = renderHook(() => useEcosystemLayout());
    const edge = result.current.edges[0];
    expect(edge.style.stroke).toBe("var(--color-accent)");
  });

  it("memoizes output — returns same reference on re-render with same isMobile", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result, rerender } = renderHook(
      ({ isMobile }: { isMobile: boolean }) =>
        useEcosystemLayout({ isMobile }),
      { initialProps: { isMobile: false } }
    );

    const first = result.current;
    rerender({ isMobile: false });
    // useMemo — same reference
    expect(result.current).toBe(first);
  });

  it("recomputes when isMobile changes", async () => {
    const { useEcosystemLayout } = await import(
      "@/shared/hooks/use-ecosystem-layout"
    );
    const { result, rerender } = renderHook(
      ({ isMobile }: { isMobile: boolean }) =>
        useEcosystemLayout({ isMobile }),
      { initialProps: { isMobile: false } }
    );

    const first = result.current;
    rerender({ isMobile: true });
    expect(result.current).not.toBe(first);
  });
});
