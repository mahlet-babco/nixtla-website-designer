export interface SocialProofBadge {
  src: string;
  alt: string;
}

export interface HubSpotFormConfig {
  formId: string;
  target: string;
  eyebrow: string;
  title: string;
  description?: string;
  descriptionClassName?: string;
  /** Use Editor 2.0 declarative embed instead of legacy v2. Default: false */
  newForm?: boolean;
  /** "split" = 2-col, "stacked" = single col, "newsletter" = centered with bg image */
  layout?: "split" | "stacked" | "newsletter";
  socialProof?: SocialProofBadge[];
  /** CSS class for the wrapping <section> (e.g. background image) */
  sectionClassName?: string;
  /** CSS class for the SectionHeader (e.g. text-white) */
  headerClassName?: string;
  /** Legacy hook options */
  cssClass?: string;
  submitButtonClass?: string;
  onFormReady?: (form: HTMLElement[] | HTMLElement, ...args: unknown[]) => void;
}

const socialProofBadges: SocialProofBadge[] = [
  {
    src: "/img/social_proof/PredictiveAnalytics_BestEstimatedROI.svg",
    alt: "Best Estimated ROI",
  },
  {
    src: "/img/social_proof/PredictiveAnalytics_BestResults.svg",
    alt: "Best Results",
  },
  {
    src: "/img/social_proof/PredictiveAnalytics_EasiestAdmin.svg",
    alt: "Easiest Admin",
  },
  {
    src: "/img/social_proof/PredictiveAnalytics_EasiestToDoBusinessWith.svg",
    alt: "Easiest to Do Business With",
  },
];

export const dataFormBookACall: HubSpotFormConfig = {
  formId: "7c4b0440-38b2-4c54-a553-57f70e4643f3",
  target: "#book-a-call-hubspot-form",
  eyebrow: "Schedule a Meeting",
  title: "Book a Call",
  description:
    "Book a call with Nixtla to learn more about our solutions and how we can help you.",
  layout: "split",
  socialProof: socialProofBadges,
};

export const dataFormFreeTrial: HubSpotFormConfig = {
  formId: "6949295d-ac5c-44d9-8cf6-cad9f8aa4be0",
  target: "#free-trial-hubspot-form",
  eyebrow: "Get Started",
  title: "Nixtla Enterprise",
  newForm: true,
  layout: "split",
  socialProof: socialProofBadges,
};

export const dataFormTimeGPT2Waitlist: HubSpotFormConfig = {
  formId: "72044c9f-fad8-4d68-8f67-6a33cbb00004",
  target: "#timegpt-2-hubspot-form",
  eyebrow: "Join the Waitlist",
  title: "TimeGPT-2.1",
  description:
    "Announcing the private preview of TimeGPT-2.1, the first multivariate model in the TimeGPT family.",
  descriptionClassName: "max-w-md",
  layout: "split",
};

export const dataFormGenAIWaitlist: HubSpotFormConfig = {
  formId: "ad22fd15-f820-45d3-a482-81213131d303",
  target: "#hubspot-form",
  eyebrow: "Join the Waitlist",
  title: "Nixtla GenAI",
  description:
    "Nixtla now offers out of the box access to other leading foundation models, MCP, and agentic capabilities. Register for early access.",
  descriptionClassName: "max-w-md",
  layout: "stacked",
};

export const dataFormNewsletter: HubSpotFormConfig = {
  formId: "e3069da8-b2a4-4eca-94cf-4d940befb563",
  target: "#newsletter-hubspot-form",
  eyebrow: "Stay updated with Nixtla",
  title: "Newsletter",
  layout: "newsletter",
  cssClass: "newsletter-hubspot-form",
  submitButtonClass: "newsletter-submit-btn",
  sectionClassName:
    "bg-cover bg-center bg-[url('/img/backgrounds/bg-newsletter.webp')]",
  headerClassName: "text-white",
  onFormReady: ($form: HTMLElement[] | HTMLElement) => {
    const el = Array.isArray($form) ? $form[0] : $form;
    const input = el.querySelector('input[type="email"], input[type="text"]');
    if (input) input.setAttribute("placeholder", "Enter your email");
  },
};
