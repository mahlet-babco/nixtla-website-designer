import type { Metadata } from "next";
import BlogGrid from "@/modules/blog/blog-grid";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Expert guides, tutorials, and insights on time series forecasting, anomaly detection, and predictive analytics. Learn from Nixtla's research and practical applications of TimeGPT.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Nixtla Blog — Time Series Forecasting Insights",
    description:
      "Expert guides, tutorials, and insights on time series forecasting, anomaly detection, and predictive analytics.",
    url: "https://www.nixtla.io/blog",
    siteName: "Nixtla",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "https://www.nixtla.io/img/og-default.webp",
        width: 2048,
        height: 1152,
        alt: "Nixtla Blog — Time Series Forecasting Insights",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nixtla Blog — Time Series Forecasting Insights",
    description:
      "Expert guides, tutorials, and insights on time series forecasting, anomaly detection, and predictive analytics.",
    images: ["https://www.nixtla.io/img/og-default.webp"],
    creator: "@nixtlainc",
  },
};

async function getBlogPosts() {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BLOG_URL}/api/all`,
      {
        next: { revalidate: 3600 },
      }
    );

    if (!response.ok) {
      console.error("Blog API returned", response.status);
      return [];
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching blog posts:", error);
    return [];
  }
}

function extractTags(posts: { tags?: string[] }[], limit = 5): string[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags ?? []) {
      const normalized = tag.trim();
      if (normalized) counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag);
}

export default async function Blog() {
  const posts = await getBlogPosts();
  const tags = extractTags(posts);

  return <BlogGrid posts={posts} tags={tags} />;
}
