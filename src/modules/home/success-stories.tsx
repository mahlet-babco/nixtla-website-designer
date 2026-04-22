"use client";

import { CardContent } from "@/shared/components/content-card/card";
import dataCustomers from "@/shared/data/stories";
import { storyDescription } from "@/shared/lib/strip-html";
import FeaturesShowcase from "@/modules/features/features-showcase";

const stories = Object.values(dataCustomers);

const SuccessStories = () => {
  return (
    <FeaturesShowcase
      eyebrow="Clear results. Measurable ROI"
      title="Success Stories"
      section="success_stories"
      items={stories}
      isCarousel
      keyExtractor={(story) => story.metadata.slug}
      spacing="mt-10 lg:mt-12"
      renderItem={(story, idx) => (
        <CardContent
          variant="customer"
          href={`/success-stories/${story.metadata.slug}`}
          className="h-full"
          tracking={{
            event: "success_story_clicked",
            label: story.metadata.slug,
            section: "success_stories",
          }}
          image={`/img/customers/backgrounds/bg-customer-${(idx % 6) + 1}.webp`}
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
        />
      )}
    />
  );
};

export default SuccessStories;
