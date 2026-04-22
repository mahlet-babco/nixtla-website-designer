import { cn } from "@/shared/lib/utils";

function HorizontalLine({
  style,
  id,
  variant,
  className: extraClass,
}: {
  style: React.CSSProperties;
  id: string;
  variant: "default" | "blog";
  className: string;
}) {
  const gradId = `h-grad-${id}`;

  if (variant === "blog") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 460 1"
        fill="none"
        preserveAspectRatio="none"
        className="absolute left-0 w-full h-px pointer-events-none z-10"
        style={style}
      >
        <path
          d="M-20.0195 0.224609L479.98 0.224569"
          stroke={`url(#${gradId})`}
          strokeOpacity="0.6"
          strokeWidth="0.449872"
        />
        <defs>
          <linearGradient
            id={gradId}
            x1="-20.0195"
            y1="-0.275391"
            x2="479.98"
            y2="-0.275438"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="white" stopOpacity="0.3" />
            <stop offset="0.263807" stopColor="white" />
            <stop offset="0.724693" stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0.3" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1440 1"
      fill="none"
      preserveAspectRatio="none"
      className={cn(
        "absolute left-0 w-full h-px pointer-events-none z-10",
        extraClass
      )}
      style={style}
    >
      <path d="M-8 0.5L1458.5 0.5" stroke={`url(#${gradId})`} />
      <defs>
        <linearGradient
          id={gradId}
          x1="-8"
          y1="0"
          x2="1449.5"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="white" stopOpacity="0.3" />
          <stop offset="0.2" stopColor="white" />
          <stop offset="0.8" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0.3" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function VerticalLine({
  style,
  id,
  variant,
  className: extraClass,
}: {
  style: React.CSSProperties;
  id: string;
  variant: "default" | "blog";
  className: string;
}) {
  const gradId = `v-grad-${id}`;

  if (variant === "blog") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1 359"
        fill="none"
        preserveAspectRatio="none"
        className="absolute top-0 h-full w-px pointer-events-none z-10"
        style={style}
      >
        <path
          d="M0.224609 -83.0684L0.224622 442.639"
          stroke={`url(#${gradId})`}
          strokeOpacity="0.6"
          strokeWidth="0.449872"
        />
        <defs>
          <linearGradient
            id={gradId}
            x1="0.724609"
            y1="-83.0684"
            x2="0.724651"
            y2="442.639"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="white" stopOpacity="0.3" />
            <stop offset="0.225962" stopColor="white" />
            <stop offset="0.793269" stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0.3" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1 457"
      fill="none"
      preserveAspectRatio="none"
      className={cn(
        "absolute top-0 h-full w-px pointer-events-none z-10",
        extraClass
      )}
      style={style}
    >
      <path d="M0.5 -180L0.5 457" stroke={`url(#${gradId})`} />
      <defs>
        <linearGradient
          id={gradId}
          x1="1"
          y1="-180"
          x2="1"
          y2="457"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="white" stopOpacity="0.3" />
          <stop offset="0.226" stopColor="white" />
          <stop offset="0.793" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0.6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Ellipsis({ style, dotColor }: { style: { left: string; top: string }; dotColor?: string }) {
  const leftVal = parseFloat(style.left);
  const isLeft = !isNaN(leftVal) && leftVal < 50;
  const isRight = !isNaN(leftVal) && leftVal >= 50;
  const computedLeft = isLeft
    ? `var(--vl-left, ${style.left})`
    : isRight
      ? `var(--vl-right, ${style.left})`
      : style.left;

  const topVal = parseFloat(style.top);
  const computedTop =
    !isNaN(topVal) && topVal > 0 && topVal < 100
      ? topVal < 50
        ? `var(--hl-first, ${style.top})`
        : `var(--hl-last, ${style.top})`
      : style.top;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="6"
      height="6"
      viewBox="0 0 6 6"
      fill="none"
      className="absolute z-20 pointer-events-none -translate-x-1/2 -translate-y-1/2"
      style={{ ...style, left: computedLeft, top: computedTop }}
    >
      <path
        d="M6 3C6 4.65685 4.65685 6 3 6C1.34315 6 0 4.65685 0 3C0 1.34315 1.34315 0 3 0C4.65685 0 6 1.34315 6 3Z"
        fill={dotColor ?? "var(--color-canvas)"}
      />
    </svg>
  );
}

interface GridLinesProps {
  hLines: string[];
  vLines: string[];
  dots?: { top: string; left: string }[];
  variant?: "default" | "blog";
  id: string;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  dotColor?: string;
}

export default function GridLines({
  hLines = [],
  vLines = [],
  dots,
  variant = "default",
  id = "grid",
  children,
  className,
  style,
  dotColor,
}: GridLinesProps) {
  const computedDots =
    dots ?? hLines.flatMap((top) => vLines.map((left) => ({ top, left })));

  const svgLines = (
    <>
      {hLines.map((top, i) => {
        const isFirst = i === 0;
        const isInnerLast = hLines.length > 2 && i === hLines.length - 2;
        const styledTop = isFirst
          ? `var(--hl-first, ${top})`
          : isInnerLast
            ? `var(--hl-last, ${top})`
            : top;
        return (
          <HorizontalLine
            key={i}
            id={`${id}-h-${i}`}
            style={{ top: styledTop }}
            variant={variant}
            className={
              isFirst ? "hline-first" : isInnerLast ? "hline-last" : ""
            }
          />
        );
      })}
      {vLines.map((left, i) => {
        const isFirst = i === 0;
        const isLast = i === vLines.length - 1;
        const styledLeft = isFirst
          ? `var(--vl-left, ${left})`
          : isLast
            ? `var(--vl-right, ${left})`
            : left;
        return (
          <VerticalLine
            key={i}
            id={`${id}-v-${i}`}
            style={{ left: styledLeft }}
            variant={variant}
            className={isFirst ? "vline-left" : isLast ? "vline-right" : ""}
          />
        );
      })}
      {computedDots.map((dot, i) => (
        <Ellipsis key={i} style={dot} dotColor={dotColor} />
      ))}
    </>
  );

  // No children → fragment, SVGs position relative to the parent
  if (!children) {
    return svgLines;
  }

  // With children → become the grid container, place children in center cell
  return (
    <div
      className={cn("relative", className)}
      style={{
        display: "grid",
        gridTemplateColumns: `var(--gl-cols, ${vLines[0]} 1fr ${vLines[0]})`,
        gridTemplateRows: `var(--gl-rows, ${hLines[0]} 1fr ${hLines[0]})`,
        ...style,
      }}
    >
      {svgLines}
      <div className="col-start-2 row-start-2 flex flex-col min-h-0 min-w-0">
        {children}
      </div>
    </div>
  );
}
