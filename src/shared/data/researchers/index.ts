import type { CtaMinimalData } from "@/modules/cta/cta-minimal";

export const dataResearchersSteps = [
  {
    keyResult: "[01]",
    title: "Send us an email",
    description:
      "Reach out to support@nixtla.io with your research details and institutional affiliation.",
  },
  {
    keyResult: "[02]",
    title: "We validate",
    description:
      "Our team reviews your application to confirm it\u2019s for legitimate research purposes.",
  },
  {
    keyResult: "[03]",
    title: "Start building",
    description:
      "Get 10,000 API calls/month for 6 months. Focus on your research, not costs.",
  },
];

export const dataResearchersIncluded = [
  "Up to 10,000 API calls per month",
  "6-month subscription after validation",
  "Full access to TimeGPT models",
  "Available for students & researchers",
  "No credit card required",
];

export const dataResearchersInReturn = [
  "Cite Nixtla in your publications",
  "Share your research with us \u2014 we\u2019d love to see it!",
];

export const dataResearchersCta: CtaMinimalData = {
  eyebrow: "",
  title: "Ready to get started?",
  description:
    "Send your research details and university affiliation to get validated.",
  action: {
    label: "Apply for Access",
    href: "/book-a-free-trial",
    trackEvent: "cta_click",
    trackProperties: {
      label: "bottom_cta_apply_for_access",
      section: "cta",
    },
  },
};
