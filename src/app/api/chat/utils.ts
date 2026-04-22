// ── Strip large arrays from previous tool results before sending to the LLM ─
// generate_forecast returns dates[] + actual[] (can be thousands of elements).
// These accumulate in message history and will blow past the 200k token limit.
// We replace them with a compact summary — the chart still renders from the
// original data stored client-side in the AI SDK's message state.
export function trimToolResults(messages: unknown[]): unknown[] {
  return messages.map((msg) => {
    if (!msg || typeof msg !== "object") return msg;
    const m = msg as { role?: string; content?: unknown };
    if (m.role !== "tool" || !Array.isArray(m.content)) return msg;

    return {
      ...m,
      content: (m.content as unknown[]).map((part) => {
        /* istanbul ignore next */
        if (!part || typeof part !== "object") return part;
        const p = part as { type?: string; result?: unknown };
        /* istanbul ignore next */
        if (p.type !== "tool-result" || !p.result || typeof p.result !== "object") return part;

        const r = p.result as Record<string, unknown>;
        if (r.error) return part; // keep errors intact

        // generate_forecast — has large dates[] / actual[] / forecast[] arrays
        if (Array.isArray(r.actual)) {
          const dates = r.dates as string[] | undefined;
          return {
            ...p,
            result: {
              _note: "Arrays omitted from LLM context to save tokens; chart data rendered client-side.",
              model: r.model,
              horizon: r.horizon,
              freq: r.freq,
              reason: r.reason,
              actual_points: (r.actual as number[]).length,
              forecast_points: Array.isArray(r.forecast) ? (r.forecast as number[]).length : /* istanbul ignore next */ 0,
              date_range: dates?.length
                ? `${dates[0]} to ${dates[dates.length - 1]}`
                : undefined,
            },
          };
        }

        return part;
      }),
    };
  });
}
