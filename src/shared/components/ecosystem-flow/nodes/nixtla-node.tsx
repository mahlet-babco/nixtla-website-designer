"use client";

import { Handle, Position } from "@xyflow/react";
import Image from "next/image";
import { cn } from "@/shared/lib/utils";

interface NixtlaNodeProps {
  data: Record<string, unknown>;
  selected?: boolean;
}

export function NixtlaNode({ data, selected }: NixtlaNodeProps) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center",
        "w-[120px] h-[120px] rounded-md",
        "bg-canvas",
        "border-2 border-accent",
        "shadow-lg shadow-accent/20",
        "transition-all duration-300",
        selected && "shadow-xl shadow-accent/30"
      )}
    >
      <div className="w-16 h-16 relative">
        <Image
          src="/img/logo/icon-black.svg"
          alt="Nixtla"
          fill
          sizes="64px"
          className="object-contain dark:hidden"
        />
        <Image
          src="/img/logo/icon-white.svg"
          alt="Nixtla"
          fill
          sizes="64px"
          className="object-contain hidden dark:block"
        />
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-brand !border-2 !border-accent"
      />
    </div>
  );
}
