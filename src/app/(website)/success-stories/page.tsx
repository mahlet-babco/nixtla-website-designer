import type { Metadata } from "next";
import { CardContent } from "@/shared/components/content-card/card";
import dataCustomers from "@/shared/data/stories";
import { storyDescription } from "@/shared/lib/strip-html";
import FeaturesGrid from "@/modules/features/features-grid";

export const metadata: Metadata = {
  title: "Success Stories",
  description:
    "See how Microsoft, Lyft, Prudential and other leading enterprises achieve measurable ROI with Nixtla's time series forecasting and anomaly detection solutions.",
  alternates: {
    canonical: "/success-stories",
  },
  openGraph: {
    title: "Client Success Stories | Nixtla",
    description:
      "See how Fortune 500 enterprises achieve measurable ROI with Nixtla's forecasting solutions.",
    url: "https://www.nixtla.io/success-stories",
  },
};

const stories = Object.values(dataCustomers);

export default function SuccessStories() {
  return (
    <FeaturesGrid
      eyebrow="Clear results. Measurable ROI"
      title="Client Success Stories"
      items={stories}
      keyExtractor={(story) => story.metadata.slug}
      renderItem={(story, index) => (
        <CardContent
          variant="customer"
          href={`/success-stories/${story.metadata.slug}`}
          tracking={{
            event: "success_story_clicked",
            label: story.metadata.slug,
            section: "success_stories",
          }}
          image={`/img/customers/backgrounds/bg-customer-${(index % 6) + 1}.webp`}
          logo={{
            src: story.hero.clientLogo,
            alt: `${story.hero.clientName} logo`,
            width:
              (
                story.hero as typeof story.hero & {
                  clientLogoWidthPixels?: number;
                }
              ).clientLogoWidthPixels ?? 200,
          }}
          stats={story.keyResults.results.slice(0, 2)}
          bodyContent={storyDescription(story)}
          actionLabel="/EXPLORE+"
          tags={story.hero.clientIndustry
            .split(",")
            .map((s: string) => s.trim())}
          tagClassName="h-7 px-3 text-ink"
        />
      )}
    />
  );
}
