// @ts-nocheck
"use client";;
import { Controls as ControlsPrimitive } from "@xyflow/react";
import { cn } from "@/shared/lib/utils";

export const Controls = ({
  className,
  ...props
}) => (
  <ControlsPrimitive
    className={cn(
      "gap-px overflow-hidden rounded-md border bg-canvas p-1 shadow-none!",
      "[&>button]:rounded-md [&>button]:border-none! [&>button]:bg-transparent! [&>button]:hover:bg-surface!",
      className
    )}
    {...props} />
);
