import { cn } from "@/shared/lib/utils";

interface BlurBoxProps {
  children: React.ReactNode;
  className?: string;
  /** Show the 1px outline border. Defaults to true. */
  showOutline?: boolean;
}

export default function BlurBox({
  children,
  className,
  showOutline = true,
}: BlurBoxProps) {
  return (
    <div
      className={cn(
        "bg-surface/5 backdrop-blur-[5.2px] p-2",
        showOutline && "outline-1 outline-canvas",
        className
      )}
    >
      {children}
    </div>
  );
}
