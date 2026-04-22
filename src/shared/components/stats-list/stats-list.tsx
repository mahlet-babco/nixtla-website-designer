import { cn } from "@/shared/lib/utils";
import { StatsType } from "@/shared/types/stats-type";

interface StatsProps {
  stats: StatsType[];
  showDivide?: boolean;
  cols: string;
  showSpacing?: boolean;
  fullBleed?: boolean;
}

export default function StatsList({
  stats,
  showDivide,
  cols,
  showSpacing = true,
  fullBleed = true,
}: StatsProps) {
  return (
    <div
      className={cn(
        fullBleed && "full-bleed",
        showSpacing && "module__spacing-top"
      )}
    >
      <div
        className={cn(
          "grid",
          cols,
          "border-y border-border",
          !fullBleed && "border-x",
          showDivide && "bg-border gap-x-px gap-y-px"
        )}
      >
        {stats.map((option, index) => (
          <div
            key={index}
            className={cn("stats__item", showDivide && "bg-canvas")}
          >
            {option.keyResult && (
              <p className="stats__result">
                {`${option.keyResult}`}
                {option.keyResultCaption && (
                  <span className="stats__caption">
                    {option.keyResultCaption}
                  </span>
                )}
              </p>
            )}
            {option.title && <p className="stats__title">{option.title}</p>}
            {option.description && (
              <p
                className="stats__description"
                dangerouslySetInnerHTML={{
                  __html: option.description,
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
