"use client";

import { CardContent } from "@/shared/components/content-card/card";
import dataTrust from "@/shared/data/home/trust-and-security";
import FeaturesShowcase from "@/modules/features/features-showcase";
import G2Medals from "@/shared/components/company/g2-medals";

const TrustAndSecurity = () => {
  return (
    <FeaturesShowcase
      eyebrow={dataTrust.eyebrow}
      title={dataTrust.heading}
      description={dataTrust.description}
      section="trust_and_security"
      headerRight={<G2Medals animated={false} />}
      items={dataTrust.features}
      keyExtractor={(feature) => feature.title}
      renderItem={(feature) => (
        <CardContent
          className="h-full"
          image={feature.bg}
          icon={feature.icon}
          title={feature.title}
          description={feature.description}
        />
      )}
    />
  );
};

export default TrustAndSecurity;
