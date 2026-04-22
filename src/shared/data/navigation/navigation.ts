export interface NavLink {
  title: string;
  description: string;
  href: string;
  /** Lucide icon name — resolved at render time */
  icon: string;
}

export const resources: NavLink[] = [
  {
    title: "Blog",
    description: "Guides, tutorials, and insights on time series forecasting.",
    href: "/blog",
    icon: "FileText",
  },
  {
    title: "Ecosystem",
    description: "Open source community and enterprise users.",
    href: "/ecosystem",
    icon: "Users",
  },
  {
    title: "Researchers & Students",
    description: "Free API access for academic research.",
    href: "/researchers-and-students",
    icon: "GraduationCap",
  },
  {
    title: "Brand Kit",
    description: "Logos, fonts, colors, and design assets.",
    href: "/brand-kit",
    icon: "Palette",
  },
];

export const documentationLinks: NavLink[] = [
  {
    title: "Quick Start",
    description: "Get started in 5 minutes",
    href: "https://www.nixtla.io/docs/forecasting/timegpt_quickstart",
    icon: "BookOpen",
  },
  {
    title: "API Reference",
    description: "Complete API documentation",
    href: "https://www.nixtla.io/docs/api-reference/validate-api-key",
    icon: "BookOpen",
  },
  {
    title: "Python SDK",
    description: "pip install nixtla",
    href: "https://www.nixtla.io/docs/forecasting/timegpt_quickstart",
    icon: "BookOpen",
  },
  {
    title: "Tutorials",
    description: "Step-by-step guides",
    href: "https://www.nixtla.io/docs/use_cases/forecasting_web_traffic",
    icon: "BookOpen",
  },
];

export const platformSolutions: NavLink[] = [
  {
    title: "Forecasting",
    description: "Accurate demand, revenue.",
    href: "/sales",
    icon: "TrendingUp",
  },
  {
    title: "Anomaly Detection",
    description: "Real-time anomaly alerts.",
    href: "/sales",
    icon: "SearchIcon",
  },
  {
    title: "Explainability",
    description: "Understand predictions.",
    href: "/sales",
    icon: "Sparkles",
  },
];

export const deploymentOptions: NavLink[] = [
  {
    title: "Self-Hosted",
    description: "Deploy on AWS, GCP.",
    href: "/sales",
    icon: "CloudCog",
  },
  {
    title: "Managed",
    description: "Turn-key solution.",
    href: "/sales",
    icon: "Cloud",
  },
  {
    title: "Premise",
    description: "For regulated.",
    href: "/sales",
    icon: "Server",
  },
];
