"use client";

import { useMemo } from "react";
import dependantsData from "@/shared/data/ecosystem/top-dependants.json";
import {
  orgNameMap,
  orgDomainMap,
  LOGO_TOKEN,
} from "@/shared/data/ecosystem/ecosystem-flow";

const NODE_WIDTH = 170;
const NIXTLA_WIDTH = 120;
const NIXTLA_HEIGHT = 120;

/**
 * Pyramid layout - Nixtla at top, orgs in expanding tiers below
 * Tier 1: 3 orgs (top stars)
 * Tier 2: 4 orgs
 * Tier 3: 5 orgs
 * Tier 4: remaining
 */
export function useEcosystemLayout({ isMobile = false } = {}) {
  return useMemo(() => {
    const nodes: Array<{
      id: string;
      type: string;
      position: { x: number; y: number };
      data: Record<string, unknown>;
    }> = [];
    const edges: Array<{
      id: string;
      source: string;
      target: string;
      type: string;
      animated: boolean;
      style: Record<string, unknown>;
    }> = [];

    // Get organizations sorted by stars
    const organizations = Object.entries(dependantsData)
      .filter(
        (
          entry
        ): entry is [
          string,
          {
            github_link: string;
            total_stars: number;
            repositories: Array<{
              repository_name: string;
              repository_url: string;
              stars: number;
              language: string;
            }>;
          },
        ] =>
          entry[0] !== "description" &&
          typeof entry[1] === "object" &&
          entry[1] !== null &&
          "total_stars" in entry[1]
      )
      .sort((a, b) => b[1].total_stars - a[1].total_stars);

    // Pyramid tier sizes — on mobile show only top 3 tiers for readability
    const tierSizes = isMobile
      ? [3, 4, 5]
      : [3, 4, 5, organizations.length - 12];
    const H_GAP = isMobile ? 140 : 220;
    const V_GAP = isMobile ? 110 : 140;

    // Add Nixtla at top center
    nodes.push({
      id: "nixtla",
      type: "nixtla",
      position: { x: -NIXTLA_WIDTH / 2, y: 0 },
      data: { label: "Nixtla" },
    });

    let orgIndex = 0;
    let totalStars = 0;
    let totalRepos = 0;

    tierSizes.forEach((tierSize, tierIdx) => {
      const tierY = NIXTLA_HEIGHT + 40 + tierIdx * V_GAP;
      const tierWidth = (tierSize - 1) * H_GAP;
      const startX = -tierWidth / 2;

      for (let i = 0; i < tierSize && orgIndex < organizations.length; i++) {
        const [orgKey, orgData] = organizations[orgIndex];
        const orgId = `org-${orgKey}`;

        const x = startX + i * H_GAP - NODE_WIDTH / 2;

        totalStars += orgData.total_stars;
        totalRepos += orgData.repositories.length;

        nodes.push({
          id: orgId,
          type: "organization",
          position: { x, y: tierY },
          data: {
            name: orgNameMap[orgKey] || orgKey,
            githubLink: orgData.github_link,
            totalStars: orgData.total_stars,
            repoCount: orgData.repositories.length,
            logoUrl: getLogoUrl(orgKey),
            logoUrlGrayscale: getLogoUrl(orgKey, true),
          },
        });

        edges.push({
          id: `e-nixtla-${orgId}`,
          source: "nixtla",
          target: orgId,
          type: "smoothstep",
          animated: true,
          style: {
            stroke: "var(--color-accent)",
            strokeWidth: 2,
            opacity: 0.4,
          },
        });

        orgIndex++;
      }
    });

    return {
      nodes,
      edges,
      stats: {
        totalOrgs: organizations.length,
        totalRepos,
        totalStars,
      },
    };
  }, [isMobile]);
}

function getLogoUrl(key: string, grayscale = false): string | null {
  const domain = orgDomainMap[key];
  if (!domain) return null;

  const params = `token=${LOGO_TOKEN}&retina=true${grayscale ? "&grayscale=true" : ""}`;
  return `https://img.logo.dev/${domain}?${params}`;
}
