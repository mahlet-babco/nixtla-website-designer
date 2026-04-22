export interface PricingPlan {
  title: string;
  subtitle: string;
  badge?: string;
  featuresLabel: string;
  features: string[];
  cta: {
    label: string;
    href: string;
    variant: "primary" | "secondary" | "outline";
  };
  /** "light" = bg-canvas text-ink, "dark" = bg-alt text-canvas */
  theme: "light" | "dark";
  tracking: {
    event: string;
    label: string;
    section: string;
  };
}

export interface PricingData {
  eyebrow: string;
  title: string;
  plans: PricingPlan[];
}

const dataPricing: PricingData = {
  eyebrow: "A solution for everyone",
  title: "Pricing Options",
  plans: [
    {
      title: "Free",
      subtitle: "Build your own pipelines",
      badge: "Free Forever",
      featuresLabel: "Open Source libraries:",
      features: [
        "StatsForecast",
        "MLForecast",
        "NeuralForecast",
        "HierarchicalForecast",
        "UtilsForecast",
        "CoreForecast",
      ],
      cta: {
        label: "View on Github",
        href: "https://github.com/Nixtla",
        variant: "primary",
      },
      theme: "light",
      tracking: {
        event: "external_link_clicked",
        label: "pricing_github",
        section: "pricing",
      },
    },
    {
      title: "Enterprise",
      subtitle: "Best-in-class forecasting for your business.",
      featuresLabel: "Everything in Open Source, plus:",
      features: [
        "Premium Models and Updates",
        "Fine-tuned on your data",
        "State-of-the-art accuracy",
        "Scalability and performance",
        "Enterprise-level security",
        "SLAs and dedicated support",
      ],
      cta: {
        label: "Book a Call",
        href: "/book-a-call",
        variant: "secondary",
      },
      theme: "dark",
      tracking: {
        event: "cta_click",
        label: "pricing_enterprise_book_call",
        section: "pricing",
      },
    },
  ],
};

export default dataPricing;

// Keep named exports for backward compatibility
export const freeFeatures = dataPricing.plans[0].features;
export const enterpriseFeatures = dataPricing.plans[1].features;
