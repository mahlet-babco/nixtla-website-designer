import FeaturesStats from "@/modules/features/features-stats";
import { dataStats } from "@/shared/data/home/stats";

const Stats = () => {
  return (
    <FeaturesStats
      title="Real outcomes delivered to customers"
      stats={dataStats}
    />
  );
};

export default Stats;
