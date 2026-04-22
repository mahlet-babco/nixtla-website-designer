// @ts-nocheck
"use client";;
import { ChevronDownIcon, SearchIcon } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";
import { cn } from "@/shared/lib/utils";

export const TaskItemFile = ({
  children,
  className,
  ...props
}) => (
  <div
    className={cn(
      "inline-flex items-center gap-1 rounded-md border bg-surface px-1.5 py-0.5 text-ink text-xs",
      className
    )}
    {...props}>
    {children}
  </div>
);

export const TaskItem = ({
  children,
  className,
  ...props
}) => (
  <div className={cn("text-ink-muted text-sm", className)} {...props}>
    {children}
  </div>
);

export const Task = ({
  defaultOpen = true,
  className,
  ...props
}) => (
  <Collapsible className={cn(className)} defaultOpen={defaultOpen} {...props} />
);

export const TaskTrigger = ({
  children,
  className,
  title,
  ...props
}) => (
  <CollapsibleTrigger asChild className={cn("group", className)} {...props}>
    {children ?? (
      <div
        className="flex w-full cursor-pointer items-center gap-2 text-ink-muted text-sm transition-colors hover:text-ink">
        <SearchIcon className="size-4" />
        <p className="text-sm">{title}</p>
        <ChevronDownIcon
          className="size-4 transition-transform group-data-[state=open]:rotate-180" />
      </div>
    )}
  </CollapsibleTrigger>
);

export const TaskContent = ({
  children,
  className,
  ...props
}) => (
  <CollapsibleContent
    className={cn(
      "data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2 text-ink outline-none data-[state=closed]:animate-out data-[state=open]:animate-in",
      className
    )}
    {...props}>
    <div className="mt-4 space-y-2 border-surface border-l-2 pl-4">
      {children}
    </div>
  </CollapsibleContent>
);
