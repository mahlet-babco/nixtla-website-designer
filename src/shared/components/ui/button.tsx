import { type ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";

import { cn } from "@/shared/lib/utils";

// ── Button ────────────────────────────────────────────────────────────────────

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-[7px] whitespace-nowrap rounded-none text-sm font-medium transition-all cursor-pointer disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:text-ink-muted disabled:grayscale [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        // Core design system variants
        primary:
          "bg-alt text-canvas border border-transparent hover:bg-hover-alt disabled:text-canvas",
        secondary:
          "bg-canvas text-ink border border-border/10 hover:bg-hover disabled:text-ink ",
        neutral:
          "bg-surface text-ink border border-transparent hover:border-border dark:hover:border-border hover:bg-hover",
        outline: "bg-canvas text-ink border border-border hover:bg-hover",
        // Utility variants
        destructive:
          "bg-destructive text-alt dark:text-canvas border border-transparent hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        ghost:
          "border border-transparent hover:bg-hover hover:text-ink dark:hover:bg-hover/50",
        link: "text-info underline-offset-4 hover:underline",
      },
      size: {
        // Core design system sizes
        small: "h-8 px-2 has-[>svg]:px-1.5",
        standard: "h-12 px-8 has-[>svg]:px-6",
        // Legacy aliases (still used across the codebase)
        xs: "h-6 gap-1 px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-12 px-8 has-[>svg]:px-6",
        // Icon sizes
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "small",
    },
  }
);

type ButtonVariants = VariantProps<typeof buttonVariants>;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonVariants {
  asChild?: boolean;
  children?: ReactNode;
}

function Button({
  className,
  variant = "primary",
  size = "small",
  asChild = false,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </Comp>
  );
}

export { Button };
