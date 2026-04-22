import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogPost from "@/modules/blog/blog-post";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getBlogPost(slug: string): Promise<any> {
  const blogUrl = process.env.NEXT_PUBLIC_BLOG_URL;
  if (!blogUrl) return null;

  try {
    const res = await fetch(`${blogUrl}/api/${slug}`, {
      next: { revalidate: 3600 },
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (!data || !data.title) return null;

    return data;
  } catch (error) {
    console.error("Error fetching blog post:", error);
    return null;
  }
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getBlogPost(slug);

  if (!data) notFound();

  return <BlogPost data={data} />;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getBlogPost(slug);

  if (!data) {
    return {
      title: "404 Page Not Found | Nixtla",
      description: "The page you are looking for could not be found.",
    };
  }

  const blogUrl = process.env.NEXT_PUBLIC_BLOG_URL;
  const ogImage = data.image ? `${blogUrl}${data.image}` : undefined;

  return {
    title: { absolute: data.seo_title || data.title },
    description: data.description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title: data.seo_title || data.title,
      description: data.description,
      type: "article",
      publishedTime: data.publicationDate || undefined,
      authors: data.author_name ? [data.author_name] : undefined,
      url: `https://www.nixtla.io/blog/${slug}`,
      ...(ogImage && {
        images: [
          {
            url: ogImage,
            width: 1200,
            height: 630,
            alt: data.seo_title || data.title,
          },
        ],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title: data.seo_title || data.title,
      description: data.description,
      ...(ogImage && { images: [ogImage] }),
    },
  };
}
