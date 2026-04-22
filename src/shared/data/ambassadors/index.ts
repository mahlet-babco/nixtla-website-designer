import type { StatsType } from "@/shared/types/stats-type";
import type { ExpandableListItem } from "@/shared/components/expandable-list/expandable-list";
import type { CtaMinimalData } from "@/modules/cta/cta-minimal";

export const whatYouDo: StatsType[] = [
  {
    keyResult: "[01]",
    keyResultCaption: "Events",
    title: "Host community events",
    description:
      "Organize meetups, hackathons, and workshops to bring Nixtla users together.",
  },
  {
    keyResult: "[02]",
    keyResultCaption: "Community",
    title: "Grow the community",
    description:
      "Keep our Slack and Reddit communities welcoming, productive, and friendly.",
  },
  {
    keyResult: "[03]",
    keyResultCaption: "Educate",
    title: "Share your knowledge",
    description:
      "Create content, tutorials, and talks to help others learn how to use Nixtla.",
  },
  {
    keyResult: "[04]",
    keyResultCaption: "Feedback",
    title: "Shape the product",
    description:
      "Provide feedback on Nixtla's products and help us improve the experience.",
  },
];

export const whatYouGet: StatsType[] = [
  {
    keyResult: "[01]",
    keyResultCaption: "Funding",
    title: "Event & compute budget",
    description:
      "Get funding to cover expenses for events and/or software expenses (compute, AI services, etc).",
  },
  {
    keyResult: "[02]",
    keyResultCaption: "Swag",
    title: "Exclusive merch",
    description:
      "Backpacks, bottles, hoodies, stickers, and more — all exclusive to ambassadors.",
  },
  {
    keyResult: "[03]",
    keyResultCaption: "Recognition",
    title: "Official badge",
    description:
      "An official badge to showcase your ambassador role in your profiles and talks.",
  },
  {
    keyResult: "[04]",
    keyResultCaption: "Direct access",
    title: "Talk to the team",
    description:
      "Brainstorm ideas, share feedback, and collaborate in a dedicated channel with Nixtla engineers.",
  },
];

export const faqItems: ExpandableListItem[] = [
  {
    id: "01",
    title: "What are the acceptance criteria?",
    description:
      "Applicants must be over 18 years old and must complete the application form, including reviewing our Community Guidelines.",
  },
  {
    id: "02",
    title: "When will I be notified?",
    description:
      "We'll notify you via email when your application is accepted. We'll do our best to get back to you soon.",
  },
  {
    id: "03",
    title: "How long do I need to commit for?",
    description:
      "That's up to you! We'd be pleased to have you as an ambassador for as long as you want. After a year, we'll reach out to see if you'd like to renew.",
  },
  {
    id: "04",
    title: "Do I need to be fluent in English?",
    description:
      "No need to be fluent. In fact, we'd love to have ambassadors from all around the world.",
  },
  {
    id: "05",
    title: "Where are the Community Guidelines?",
    description:
      "You can find them on our GitHub repository, in the CONTRIBUTING.md file of any Nixtla open source project.",
  },
  {
    id: "06",
    title: "I have more questions. Who can I ask?",
    description:
      "Ask away! Reach out to us via our Slack community or send us an email at ambassadors@nixtla.io.",
  },
];

export const ctaData: CtaMinimalData = {
  eyebrow: "Ambassadors",
  title: "Are you in?",
  description:
    "Spaces are limited. If you're excited about becoming a Nixtla Ambassador, make sure to apply.",
  action: {
    label: "Apply now",
    href: "https://forms.gle/nixtla-ambassadors",
    showArrow: true,
    trackEvent: "cta_click",
    trackProperties: { label: "ambassadors_apply", section: "cta" },
  },
};
