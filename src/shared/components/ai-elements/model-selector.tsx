import type React from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/shared/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

// NOTE:
// Radix Dialog (modal=true by default) locks document scrolling by adding
// `data-scroll-locked` to <body> (and often compensates scrollbar width),
// which can cause the whole page to "jump" when opening the selector.
//
// We want this selector to behave like a lightweight picker, not a blocking modal,
// so we default it to non-modal to avoid scroll-locking.
export const ModelSelector = ({ modal = false, ...props }: React.ComponentPropsWithoutRef<typeof Dialog> & { modal?: boolean }) => (
  <Dialog modal={modal} {...props} />
);

export const ModelSelectorTrigger = (props: React.ComponentPropsWithoutRef<typeof DialogTrigger>) => (
  <DialogTrigger {...props} />
);

export const ModelSelectorContent = ({
  className,
  children,
  title = "Model Selector",
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogContent> & { title?: string }) => (
  <DialogContent
    // Use an explicit full-screen backdrop (not Radix's overlay) so the page
    // reliably darkens even when the dialog is non-modal.
    backdropClassName="z-[1000]"
    className={cn("z-[1001] p-0", className)}
    {...props}
  >
    <DialogTitle className="sr-only">{title}</DialogTitle>
    <Command className="**:data-[slot=command-input-wrapper]:h-auto">
      {children}
    </Command>
  </DialogContent>
);

const ModelSelectorDialog = (props: React.ComponentPropsWithoutRef<typeof CommandDialog>) => <CommandDialog {...props} />;

export const ModelSelectorInput = ({ className, ...props }: React.ComponentPropsWithoutRef<typeof CommandInput>) => (
  <CommandInput className={cn("h-auto py-3.5", className)} {...props} />
);

export const ModelSelectorList = (props: React.ComponentPropsWithoutRef<typeof CommandList>) => <CommandList {...props} />;

export const ModelSelectorEmpty = (props: React.ComponentPropsWithoutRef<typeof CommandEmpty>) => <CommandEmpty {...props} />;

export const ModelSelectorGroup = (props: React.ComponentPropsWithoutRef<typeof CommandGroup>) => <CommandGroup {...props} />;

export const ModelSelectorItem = (props: React.ComponentPropsWithoutRef<typeof CommandItem>) => (
  <CommandItem className="cursor-pointer" {...props} />
);

const ModelSelectorShortcut = (props: React.ComponentPropsWithoutRef<typeof CommandShortcut>) => <CommandShortcut {...props} />;

const ModelSelectorSeparator = (props: React.ComponentPropsWithoutRef<typeof CommandSeparator>) => <CommandSeparator {...props} />;

export const ModelSelectorLogo = ({ provider, className, ...props }: React.ComponentPropsWithoutRef<"img"> & { provider: string }) => (
  <img
    {...props}
    alt={`${provider} logo`}
    className={cn("size-3 dark:invert", className)}
    height={12}
    src={`https://models.dev/logos/${provider}.svg`}
    width={12}
  />
);

const ModelSelectorLogoGroup = ({ className, ...props }: React.ComponentPropsWithoutRef<"div">) => (
  <div
    className={cn(
      "-space-x-1 flex shrink-0 items-center [&>img]:rounded-full [&>img]:bg-canvas [&>img]:p-px [&>img]:ring-1 dark:[&>img]:bg-alt",
      className
    )}
    {...props}
  />
);

export const ModelSelectorName = ({ className, ...props }: React.ComponentPropsWithoutRef<"span">) => (
  <span
    className={cn("flex-1 truncate text-left cursor-pointer", className)}
    {...props}
  />
);
