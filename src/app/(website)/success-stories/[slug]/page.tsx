import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStoryIndex } from "@/shared/data/stories";
import CaseStudyCustomer from "@/modules/case-study/case-study-customer";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  let storyData = null;
  try {
    storyData = (await import(`@/shared/data/stories/${slug}`)).default;
  } catch (e) {
    return notFound();
  }

  if (!storyData) {
    return {
      title: "Not Found",
      description: "Story not found.",
    };
  }

  const ogImage = storyData.metadata.ogImage
    ? `https://www.nixtla.io${storyData.metadata.ogImage}`
    : storyData.hero?.heroImage
      ? `https://www.nixtla.io${storyData.hero.heroImage}`
      : undefined;

  return {
    title: {
      absolute: storyData.metadata.title,
    },
    description: storyData.metadata.description,
    alternates: {
      canonical: `/success-stories/${slug}`,
    },
    openGraph: {
      title: storyData.metadata.title,
      description: storyData.metadata.description,
      type: "article",
      url: `https://www.nixtla.io/success-stories/${slug}`,
      ...(ogImage && {
        images: [
          {
            url: ogImage,
            width: 1200,
            height: 630,
            alt: storyData.metadata.title,
          },
        ],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title: storyData.metadata.title,
      description: storyData.metadata.description,
      ...(ogImage && { images: [ogImage] }),
    },
  };
}

export default async function SuccessStory({ params }: PageProps) {
  const { slug } = await params;
  let storyData = null;
  try {
    storyData = (await import(`@/shared/data/stories/${slug}`)).default;
  } catch (e) {
    return notFound();
  }

  return (
    <CaseStudyCustomer storyData={storyData} storyIndex={getStoryIndex(slug)} />
  );
}
