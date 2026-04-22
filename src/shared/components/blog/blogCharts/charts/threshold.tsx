import { ReferenceLine } from "recharts";
import type { ResolvedThreshold } from "@/shared/types/charts";

interface ThresholdProps {
  thresholds: ResolvedThreshold[] | null;
  getColor: (color: string) => string;
}

const Threshold = ({ thresholds, getColor }: ThresholdProps) => {
  return thresholds?.map((threshold, index) => (
    <ReferenceLine
      key={`threshold-${index}`}
      x={threshold.x}
      stroke={getColor(threshold.color)}
      strokeDasharray={threshold.strokeDashArray}
      strokeWidth={threshold.strokeWidth}
    />
  ));
};

export default Threshold;
