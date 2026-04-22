import type { CtaMinimalData } from "@/modules/cta/cta-minimal";

export const dataCtaCareers: CtaMinimalData = {
  eyebrow: "Join Us",
  title: "Careers",
  description:
    "We are always looking for great people! Feel free to submit your resume here. We'll be in touch when something aligns.",
  descriptionClassName: "mx-auto max-w-xl",
  center: true,
  action: {
    label: "Apply for a role at Nixtla",
    href: "https://apply.workable.com/nixtla/j/1F53E4D208/",
    external: true,
    trackEvent: "careers_clicked",
    trackProperties: { location: "company" },
  },
};
