"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { CardContent } from "@/shared/components/content-card/card";
import FeaturesGrid from "@/modules/features/features-grid";

export interface BlogPost {
  fileName: string;
  title: string;
  description: string;
  image: string;
  tags?: string[];
}

interface BlogListingProps {
  posts: BlogPost[];
  tags: string[];
}

function BlogToolbar({
  tags,
  selectedTag,
  onTagChange,
  searchQuery,
  onSearchChange,
}: {
  tags: string[];
  selectedTag: string | null;
  onTagChange: (tag: string | null) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}) {
  return (
    <div className="blog-grid__toolbar">
      <div className="blog-grid__tags">
        <Button
          variant={selectedTag === null ? "primary" : "neutral"}
          onClick={() => onTagChange(null)}
        >
          All
        </Button>
        {tags.map((tag) => (
          <Button
            key={tag}
            variant={selectedTag === tag ? "primary" : "neutral"}
            onClick={() => onTagChange(tag)}
          >
            {tag}
          </Button>
        ))}
      </div>

      <div className="blog-grid__search">
        <Image
          className="blog-grid__search-icon"
          src="/img/search.svg"
          alt="search"
          width={16}
          height={16}
        />
        <Input
          type="text"
          placeholder="Search ..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="blog-grid__search-input"
        />
      </div>
    </div>
  );
}

export default function BlogGrid({ posts, tags }: BlogListingProps) {
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPosts = useMemo(() => {
    let result = posts.filter((post) => post.image);

    if (selectedTag) {
      result = result.filter((post) =>
        post.tags?.some(
          (tag) => tag.toLowerCase() === selectedTag.toLowerCase()
        )
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (post) =>
          post.title.toLowerCase().includes(query) ||
          post.description.toLowerCase().includes(query)
      );
    }

    return result;
  }, [posts, selectedTag, searchQuery]);

  return (
    <FeaturesGrid
      eyebrow="Guides, tutorials, and insights on time series forecasting"
      title="Nixtla Blog"
      as="h1"
      size="h2"
      items={filteredPosts}
      keyExtractor={(post) => post.fileName}
      gap="gap-y-5"
      toolbar={
        <BlogToolbar
          tags={tags}
          selectedTag={selectedTag}
          onTagChange={setSelectedTag}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      }
      renderItem={(post, idx) => (
        <CardContent
          variant="editorial"
          href={`/blog/${post.fileName.replace(".md", "")}`}
          prefetch
          image={`/img/blog/backgrounds/blog-bg-${(idx % 6) + 1}.webp`}
          gridLinesId={`blog-${idx}`}
          mediaContent={
            <Image
              src={`${process.env.NEXT_PUBLIC_BLOG_URL}${post.image}`}
              alt={post.title}
              fill
              className="object-cover invert dark:invert-0"
            />
          }
          title={post.title}
          description={post.description}
          actionLabel="/EXPLORE+"
          tags={post.tags?.slice(0, 2)}
        />
      )}
    />
  );
}
