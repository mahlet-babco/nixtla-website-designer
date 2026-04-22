interface MarkerIconProps {
  cx: number;
  cy: number;
  size: number;
  color: string;
  strokeWidth?: number;
}

export const CrossMarkerIcon = ({
  cx,
  cy,
  size,
  color,
  strokeWidth = 3,
}: MarkerIconProps) => (
  <g>
    <line
      x1={cx - size}
      y1={cy - size}
      x2={cx + size}
      y2={cy + size}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <line
      x1={cx + size}
      y1={cy - size}
      x2={cx - size}
      y2={cy + size}
      stroke={color}
      strokeWidth={strokeWidth}
    />
  </g>
);

export const CircleMarkerIcon = ({
  cx,
  cy,
  size,
  color,
  strokeWidth = 2,
}: MarkerIconProps) => (
  <circle
    cx={cx}
    cy={cy}
    r={size}
    fill={color}
    stroke={color}
    strokeWidth={strokeWidth}
  />
);

export const TriangleMarkerIcon = ({
  cx,
  cy,
  size,
  color,
  strokeWidth = 2,
}: MarkerIconProps) => {
  const height = size * 1.5;
  const width = size * 1.3;
  const points = `${cx},${cy - height} ${cx - width},${cy + height / 2} ${
    cx + width
  },${cy + height / 2}`;

  return (
    <polygon
      points={points}
      fill={color}
      stroke={color}
      strokeWidth={strokeWidth}
    />
  );
};

export const DotMarkerIcon = ({
  cx,
  cy,
  size,
  color,
  strokeWidth = 2,
}: MarkerIconProps) => (
  <circle
    cx={cx}
    cy={cy}
    r={size}
    fill={color}
    stroke={color}
    strokeWidth={strokeWidth}
  />
);
