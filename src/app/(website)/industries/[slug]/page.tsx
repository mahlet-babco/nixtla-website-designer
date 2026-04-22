import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { industryCaseStudies } from "@/shared/data/industries";
import CaseStudyIndustry from "@/modules/case-study/case-study-industry";

const validSlugs = Object.keys(industryCaseStudies);

export function generateStaticParams() {
  return validSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = industryCaseStudies[slug];
  if (!data) return {};

  const { metadata } = data;
  return {
    title: metadata.title,
    description: metadata.description,
    alternates: { canonical: metadata.canonical },
    openGraph: {
      title: metadata.ogTitle,
      description: metadata.ogDescription,
      url: metadata.ogUrl,
      images: [metadata.ogImage],
    },
  };
}

export default async function IndustryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dataIndustry = industryCaseStudies[slug];

  if (!dataIndustry) notFound();

  return <CaseStudyIndustry dataIndustry={dataIndustry} />;
}
