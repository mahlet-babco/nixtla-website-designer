export interface TrustFeature {
  icon: string;
  bg: string;
  title: string;
  description: string;
}

export interface TrustAndSecurityData {
  eyebrow: string;
  heading: string;
  description: string;
  features: TrustFeature[];
}

const dataTrust: TrustAndSecurityData = {
  eyebrow: "Best enterprise standards",
  heading: "AI you can trust",
  description:
    "Easy to set up, run, and upgrade on your own infrastructure. Seamless\nintegration with AWS, GCP, Azure, Snowflake and Databricks.",
  features: [
    {
      icon: "/img/trust-center/secureIcon.svg",
      bg: "/img/backgrounds/bg-carousel-1.webp",
      title: "Secure and Compliant",
      description:
        "Your data never leaves your own infrastructure. Zero data egress. Zero data retention. SOC 2 Type II in progress.",
    },
    {
      icon: "/img/trust-center/fineTune.svg",
      bg: "/img/backgrounds/bg-carousel-2.webp",
      title: "Fine Tune on your data",
      description:
        "A customized and self improving model that learns from your data to get the best possible predictions.",
    },
    {
      icon: "/img/trust-center/advancedIcon.svg",
      bg: "/img/backgrounds/bg-carousel-3.webp",
      title: "Advanced Explainability",
      description:
        "Transform your data into accurate, explainable, forecasts without the need to build and maintain complex models. Forecast Smarter. Act Faster.",
    },
  ],
};

export default dataTrust;
