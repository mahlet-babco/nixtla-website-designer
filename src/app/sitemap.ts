import dataCustomers from "@/shared/data/stories";
import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

const BASE_URL = "https://www.nixtla.io";

async function getBlogSlugs(): Promise<string[]> {
  if (!process.env.NEXT_PUBLIC_BLOG_URL) return [];
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BLOG_URL}/api/all`);

    if (!response.ok) {
      console.error(
        `Failed to fetch blog posts: ${response.status} ${response.statusText}`
      );
      return [];
    }

    const posts = await response.json();

    if (!Array.isArray(posts)) {
      console.error("Blog API returned non-array response payload");
      return [];
    }

    return posts.map((post) => post.fileName.replace(".md", ""));
  } catch (error) {
    console.error("Error fetching blog posts:", error);
    return [];
  }
}

function getSuccessStorySlugs(): string[] {
  return Object.values(dataCustomers).map((story) => story.metadata.slug);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = BASE_URL;

  const blogPosts = await getBlogSlugs();
  const successStories = getSuccessStorySlugs();

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/company`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...blogPosts.map((slug) => ({
      url: `${baseUrl}/blog/${slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    { url: `${baseUrl}/success-stories`, lastModified: new Date() },
    ...successStories.map((slug) => ({
      url: `${baseUrl}/success-stories/${slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${baseUrl}/ecosystem`, lastModified: new Date() },
    { url: `${baseUrl}/industries`, lastModified: new Date() },
    { url: `${baseUrl}/industries/energy`, lastModified: new Date() },
    { url: `${baseUrl}/industries/supply-chain`, lastModified: new Date() },
    {
      url: `${baseUrl}/industries/financial-markets`,
      lastModified: new Date(),
    },
    { url: `${baseUrl}/genai-waitlist`, lastModified: new Date() },
    { url: `${baseUrl}/timegpt-2-waitlist`, lastModified: new Date() },
    { url: `${baseUrl}/ambassadors`, lastModified: new Date() },
    { url: `${baseUrl}/book-a-call`, lastModified: new Date() },
    { url: `${baseUrl}/book-a-free-trial`, lastModified: new Date() },
    {
      url: `${baseUrl}/researchers-and-students`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/brand-kit`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
}
