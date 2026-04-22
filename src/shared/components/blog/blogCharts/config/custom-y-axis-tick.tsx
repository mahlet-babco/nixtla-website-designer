interface CustomYAxisTickProps {
  x?: number;
  y?: number;
  payload?: Record<string, any>;
  chartData: Record<string, any>;
}

const CustomYAxisTick = ({
  x,
  y,
  payload,
  chartData,
}: CustomYAxisTickProps) => {
  const { chartGridColor } = chartData;

  if (!payload || payload.value === undefined || !chartData) {
    return null;
  }

  const formattedValue =
    payload.value < 1000
      ? payload.value.toFixed(0)
      : `${(payload.value / 1000).toFixed(0)}K`;

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dy={1}
        textAnchor="end"
        fill={chartGridColor}
        className="eyebrow-sm text-ink-muted"
        style={{ fontSize: "12px" }}
      >
        {formattedValue}
      </text>
    </g>
  );
};

export default CustomYAxisTick;
