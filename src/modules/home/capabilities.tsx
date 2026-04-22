import FeaturesAccordion from "@/modules/features/features-accordion";
import { dataCapabilities } from "@/shared/data/home/capabilities";

export default function Capabilities() {
  return (
    <FeaturesAccordion
      eyebrow="Features"
      title="Capabilities."
      description="From first evaluation to enterprise scale - everything you need to build, deploy, and maintain forecasting at any scale."
      descriptionClassName="md:max-w-lg"
      titleClassName="py-6"
      animated
      items={dataCapabilities}
    />
  );
}
