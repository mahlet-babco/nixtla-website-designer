"use client";

import Image from "next/image";
import { cn } from "@/shared/lib/utils";
import { useHeaderOffset } from "@/shared/hooks/use-header-offset";
import useBlogPost from "@/shared/hooks/use-blog-post";
import HeroFixed from "@/modules/heros/hero-fixed";
import TableOfContents from "@/shared/components/blog/table-of-contents";
import CopyCodeBlocks from "@/shared/components/blog/copy-code-blocks";
import SectionHeader from "@/shared/components/section-header/section-header";

/* ── Types ── */

interface BlogPostData {
  content: string;
  publication_date: string;
  title?: string;
  description?: string;
  author_name?: string;
  author_image?: string;
  author_position?: string;
  readTimeMinutes?: number;
  charts?: Record<string, unknown>;
  chartMultiples?: Record<string, unknown>;
  [key: string]: unknown;
}

interface BlogPostProps {
  data: BlogPostData;
}

/* ── Author byline ── */

function AuthorByline({
  name,
  position,
  image,
}: {
  name: string;
  position: string;
  image: string;
}) {
  return (
    <div className="blog-post__byline">
      <Image
        src={`${process.env.NEXT_PUBLIC_BLOG_URL}${image}`}
        className="blog-post__avatar"
        alt={name}
        width={80}
        height={80}
      />
      <div className="blog-post__byline-text">
        <div className="eyebrow-sm">{name}</div>
        <div className="blog-post__byline-role">{position}</div>
      </div>
    </div>
  );
}

/* ── Main module ── */

export default function BlogPost({ data }: BlogPostProps) {
  const { article, renderedContent } = useBlogPost(data);
  const stickyTop = useHeaderOffset();

  return (
    <div>
      <HeroFixed>
        <SectionHeader
          eyebrow="Nixtla Blog"
          title={article?.title}
          description={article?.description}
          as="h1"
          size="h2"
          titleClassName="blog-post__title"
          descriptionClassName="blog-post__description"
          center={false}
        >
          <div className="blog-post__meta">
            {article?.publicationDateFormatted} • {article?.readTimeMinutes} min
            read
          </div>
          {article?.author_image &&
            article?.author_name &&
            article?.author_position && (
              <AuthorByline
                name={article.author_name}
                position={article.author_position}
                image={article.author_image}
              />
            )}
        </SectionHeader>
      </HeroFixed>

      <div className="blog-post__article">
        <aside className={cn("blog-post__sidebar", stickyTop)}>
          <TableOfContents article={article} />
        </aside>
        <div className="blog-post__content">
          <CopyCodeBlocks />
          {renderedContent}
        </div>
      </div>
    </div>
  );
}
