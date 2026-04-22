"use client";

interface EventsTableProps {
  data: Array<{ name: string; visitors: number; count: number }>;
}

export function EventsTable({ data }: EventsTableProps) {
  return (
    <div className="analytics-card">
      <h3 className="section-label">Custom Events</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-ink-muted">
              <th className="pb-2 pr-4 font-medium">Event</th>
              <th className="pb-2 px-4 text-right font-medium">
                Unique Visitors
              </th>
              <th className="pb-2 pl-4 text-right font-medium">Total Events</th>
            </tr>
          </thead>
          <tbody>
            {data.map((event) => (
              <tr
                key={event.name}
                className="border-b border-border/50 last:border-0"
              >
                <td className="py-2.5 pr-4 font-mono text-xs">{event.name}</td>
                <td className="py-2.5 px-4 text-right tabular-nums">
                  {event.visitors.toLocaleString()}
                </td>
                <td className="py-2.5 pl-4 text-right font-medium tabular-nums">
                  {event.count.toLocaleString()}
                </td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={3} className="py-8 text-center text-ink-muted">
                  No custom events tracked yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
