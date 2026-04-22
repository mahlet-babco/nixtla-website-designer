"use client";
import { CheckIcon, CopyIcon } from "lucide-react";
import {
  cloneElement,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import type {
  TabsProps,
  TabsTriggerProps,
  TabsContentProps,
} from "@radix-ui/react-tabs";
import { Button } from "@/shared/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { cn } from "@/shared/lib/utils";

export const Snippet = ({ className, ...props }: TabsProps) => (
  <Tabs
    className={cn(
      "group w-full gap-0 overflow-hidden rounded-md border",
      className
    )}
    {...props}
  />
);

export const SnippetHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-row items-center justify-between border-b bg-canvas p-1",
      className
    )}
    {...props}
  />
);

interface SnippetCopyButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> {
  value?: string;
  onCopy?: () => void;
  onError?: (reason: unknown) => void;
  timeout?: number;
  asChild?: boolean;
  children?: ReactElement | ReactNode;
}

export const SnippetCopyButton = ({
  asChild,
  value,
  onCopy,
  onError,
  timeout = 2000,
  children,
  ...props
}: SnippetCopyButtonProps) => {
  const [isCopied, setIsCopied] = useState(false);

  const copyToClipboard = () => {
    if (
      typeof window === "undefined" ||
      !navigator.clipboard.writeText ||
      !value
    ) {
      return;
    }

    navigator.clipboard.writeText(value).then(() => {
      setIsCopied(true);
      onCopy?.();

      setTimeout(() => setIsCopied(false), timeout);
    }, onError);
  };

  if (asChild && children) {
    return cloneElement(children as ReactElement<{ onClick?: () => void }>, {
      onClick: copyToClipboard,
    });
  }

  const icon = isCopied ? <CheckIcon size={14} /> : <CopyIcon size={14} />;

  return (
    <Button
      aria-label={isCopied ? "Copied" : "Copy to clipboard"}
      onClick={copyToClipboard}
      size="icon"
      variant="neutral"
      {...props}
    >
      {children ?? icon}
    </Button>
  );
};

export const SnippetTabsList = TabsList;

export const SnippetTabsTrigger = ({
  className,
  ...props
}: TabsTriggerProps) => (
  <TabsTrigger className={cn("gap-1.5", className)} {...props} />
);

export const SnippetTabsContent = ({
  className,
  children,
  ...props
}: TabsContentProps & { children?: ReactNode }) => (
  <TabsContent
    className={cn("mt-0 bg-canvas p-4 text-lg", className)}
    {...props}
  >
    <pre className="break-all overflow-x-auto whitespace-pre-wrap">
      {children}
    </pre>
  </TabsContent>
);
