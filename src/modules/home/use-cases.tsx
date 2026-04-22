"use client";

import { CardContent } from "@/shared/components/content-card/card";
import dataIndustries from "@/shared/data/industries";
import FeaturesShowcase from "@/modules/features/features-showcase";

const UseCases = () => {
  return (
    <FeaturesShowcase
      eyebrow="Industry wide applications"
      title="Use Cases"
      section="use_cases"
      items={dataIndustries}
      keyExtractor={(item) => item.id}
      renderItem={(item) => (
        <CardContent
          href={item.href}
          className="h-full"
          image={item.image}
          icon={item.icon}
          title={item.title}
          description={item.description}
          actionLabel="/READ MORE+"
        />
      )}
    />
  );
};

export default UseCases;
