export interface StoryData {
  metadata: Record<string, unknown>;
  hero: {
    clientName: string;
    heroDescription: string;
    clientIndustry: string;
    clientLogo: string;
    clientLogoWidthPixels?: number;
    heroLogoWidth?: string;
  };
  keyResults?: {
    results: { value: string; text: string; description: string }[];
  };
  companyOverview: {
    backgroundImage: string;
    sectionTitle: string;
    subtitle: string;
    paragraphs: string[];
    stats?: { value: string; label: string }[];
  };
  challengeSolution?: {
    challengeTitle: string;
    challengeSummary: string;
    challengePoints: string[];
    solutionTitle: string;
    solutionSummary: string;
    solutionPoints: string[];
  };
  implementationTimeline?: {
    sectionDescription: string;
    timelineSteps: { phase: string; title: string; description: string }[];
  };
  businessOutcomes?: {
    sectionDescription: string;
    sectionTitle: string;
    outcomes: { title: string; bulletPoints?: string[] }[];
  };
  testimonial?: {
    quote: string | null;
    authorName: string | null;
    authorTitle: string | null;
  };
}
