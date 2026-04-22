export interface FooterLink {
  label: string;
  href: string | null;
  external?: boolean;
  isWaitlistLink?: boolean;
  isCookieSettings?: boolean;
}

export interface FooterNavSection {
  title: string;
  links: FooterLink[];
}

export interface AwardItem {
  src: string;
  alt: string;
  href: string;
  className: string;
}

export interface SocialLink {
  icon: string;
  href: string;
  label: string;
}

export const socialLinks: SocialLink[] = [
  {
    icon: "/img/footer/x.svg",
    href: "https://x.com/nixtlainc",
    label: "Follow Nixtla on X (Twitter)",
  },
  {
    icon: "/img/footer/github.svg",
    href: "https://github.com/Nixtla",
    label: "Visit Nixtla on GitHub",
  },
  {
    icon: "/img/footer/linkedin.svg",
    href: "https://www.linkedin.com/company/nixtlainc/",
    label: "Connect with Nixtla on LinkedIn",
  },
];

export const navigationFooter: FooterNavSection[] = [
  {
    title: "Enterprise",
    links: [
      { label: "About", href: "/company" },
      { label: "Use Cases", href: "/industries" },
      { label: "Success Stories", href: "/success-stories" },
      { label: "Developers", href: "https://nixtla.io/docs", external: true },
      { label: "GenAI Waitlist", href: null, isWaitlistLink: true },
      { label: "Brand Kit", href: "/brand-kit" },
    ],
  },
  {
    title: "Open Source",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "Developers", href: "https://nixtla.io/docs" },
      {
        label: "Nixtlaverse",
        href: "https://nixtlaverse.nixtla.io",
        external: true,
      },
      { label: "GitHub", href: "https://github.com/Nixtla", external: true },
    ],
  },
  {
    title: "Legal",
    links: [
      {
        label: "Terms of Service",
        href: "https://nixtla.io/docs/about/terms-and-conditions",
      },
      {
        label: "Privacy Policy",
        href: "https://nixtla.io/docs/about/privacy-notice",
      },
      {
        label: "Trust Center",
        href: "https://trust.nixtla.io/",
        external: true,
      },
      {
        label: "Cookie Settings",
        href: null,
        isCookieSettings: true,
      },
    ],
  },
];

export const awards: AwardItem[] = [
  {
    src: "/img/footer/fast-company.webp",
    alt: "Fast Company Next Big Things in Tech 2024",
    href: "https://www.fastcompany.com/next-big-things-in-tech/list",
    className: "h-12 w-auto",
  },
  {
    src: "/img/social_proof/PredictiveAnalytics_BestResults.svg",
    alt: "G2 Best Results award",
    href: "https://www.g2.com/es/products/nixtla/reviews",
    className: "h-[52px] w-auto",
  },
  {
    src: "/img/footer/g2-medal.svg",
    alt: "G2 award medal",
    href: "https://www.g2.com/es/products/nixtla/reviews",
    className: "h-[52px] w-auto",
  },
];
