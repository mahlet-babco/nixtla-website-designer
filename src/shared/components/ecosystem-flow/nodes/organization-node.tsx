"use client";

import { Handle, Position } from "@xyflow/react";
import { Star, GitFork, ExternalLink } from "lucide-react";
import Image from "next/image";
import { cn } from "@/shared/lib/utils";
import { track } from "@/shared/lib/analytics";

interface OrganizationNodeData {
  name: string;
  githubLink: string;
  totalStars: number;
  repoCount: number;
  isHighlighted?: boolean;
  logoUrl?: string;
  logoUrlGrayscale?: string;
}

interface OrganizationNodeProps {
  data: OrganizationNodeData;
  selected?: boolean;
}

export function OrganizationNode({ data, selected }: OrganizationNodeProps) {
  const {
    name,
    githubLink,
    totalStars,
    repoCount,
    isHighlighted,
    logoUrl,
    logoUrlGrayscale,
  } = data;

  const formatStars = (stars: number) => {
    if (stars >= 1000) {
      return `${(stars / 1000).toFixed(1)}k`;
    }
    return stars.toString();
  };

  return (
    <button
      type="button"
      className={cn(
        "group relative flex flex-col text-left",
        "w-[170px] px-3 py-2.5 rounded-sm",
        "bg-canvas",
        "border border-border",
        "shadow-sm",
        "transition-all duration-300 cursor-pointer",
        "hover:border-accent/60 hover:shadow-md hover:-translate-y-0.5",
        (selected || isHighlighted) &&
          "border-accent shadow-lg shadow-accent/20 scale-105"
      )}
      onClick={() => {
        track({
          event: "external_link_clicked",
          properties: { link: name, location: "ecosystem" },
        });
        window.open(githubLink, "_blank");
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2 !h-2 !bg-brand !border-2 !border-accent"
      />

      <div className="flex items-center gap-2 mb-1.5">
        {logoUrl && (
          <>
            <Image
              src={logoUrl}
              alt={name}
              width={20}
              height={20}
              className="object-contain dark:hidden"
              unoptimized
            />
            <Image
              src={logoUrlGrayscale || logoUrl}
              alt={name}
              width={20}
              height={20}
              className="object-contain hidden dark:block invert brightness-150"
              unoptimized
            />
          </>
        )}
        <span className="text-ui-mono text-xs font-medium truncate flex-1">
          {name}
        </span>
        <ExternalLink className="w-3 h-3 text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
      </div>

      <div className="flex items-center gap-3 text-ui-mono text-[0.625rem] text-ink-muted">
        <span className="flex items-center gap-1">
          <Star className="w-3 h-3 text-yellow-500" />
          {formatStars(totalStars)}
        </span>
        <span className="flex items-center gap-1">
          <GitFork className="w-3 h-3 text-brand" />
          {repoCount}
        </span>
      </div>
    </button>
  );
}
