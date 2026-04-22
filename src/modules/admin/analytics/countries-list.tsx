"use client";

interface CountriesListProps {
  data: Array<{ country: string; visitors: number }>;
}

export function CountriesList({ data }: CountriesListProps) {
  const maxVisitors = data[0]?.visitors || 1;

  return (
    <div className="analytics-card">
      <h3 className="section-label">Top Countries</h3>
      <div className="space-y-2">
        {data.map((item) => (
          <div key={item.country} className="flex items-center gap-3">
            <div className="relative flex-1">
              <div
                className="absolute inset-y-0 left-0 rounded-sm bg-chart-1"
                style={{ width: `${(item.visitors / maxVisitors) * 100}%` }}
              />
              <span className="relative z-10 block px-2 py-1 text-sm">
                {item.country || "(not set)"}
              </span>
            </div>
            <span className="min-w-[4rem] text-right text-sm font-medium tabular-nums text-ink-muted">
              {item.visitors.toLocaleString()}
            </span>
          </div>
        ))}
        {data.length === 0 && (
          <p className="py-4 text-center text-sm text-ink-muted">No data</p>
        )}
      </div>
    </div>
  );
}
