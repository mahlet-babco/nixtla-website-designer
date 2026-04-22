import { describe, it, expect } from "vitest";
import { preprocessMdx } from "@/shared/lib/mdx-preprocessor";

describe("preprocessMdx", () => {
  it("strips frontmatter and returns it separately", () => {
    const raw = `---
title: Test Page
description: A test
---

# Hello World`;

    const result = preprocessMdx(raw);
    expect(result.frontmatter.title).toBe("Test Page");
    expect(result.frontmatter.description).toBe("A test");
    expect(result.content).toContain("# Hello World");
    expect(result.content).not.toContain("---");
  });

  it("handles content without frontmatter", () => {
    const raw = "# No Frontmatter\n\nSome content";
    const result = preprocessMdx(raw);
    expect(result.frontmatter).toEqual({});
    expect(result.content).toContain("# No Frontmatter");
  });

  it("converts self-closing MDX components to div with data attributes", () => {
    const raw = '<Card title="My Card" href="/test" />';
    const result = preprocessMdx(raw);
    expect(result.content).toContain('data-component="card"');
    expect(result.content).toContain('data-title="My Card"');
    expect(result.content).toContain('data-href="/test"');
  });

  it("converts opening and closing MDX components", () => {
    const raw = "<Note>This is a note</Note>";
    const result = preprocessMdx(raw);
    expect(result.content).toContain('data-component="note"');
    expect(result.content).toContain("This is a note");
    expect(result.content).toContain("</div>");
  });

  it("converts CardGroup with JSX expression attributes", () => {
    const raw = "<CardGroup cols={3}>content</CardGroup>";
    const result = preprocessMdx(raw);
    expect(result.content).toContain('data-component="cardgroup"');
    expect(result.content).toContain('data-cols="3"');
  });

  it("removes import statements", () => {
    const raw = `import { Card } from '@/components/Card'\nimport React from 'react'\n\n# Title`;
    const result = preprocessMdx(raw);
    expect(result.content).not.toContain("import");
    expect(result.content).toContain("# Title");
  });

  it("removes export statements", () => {
    const raw = `export default function Page() {}\nexport const meta = {}\n\n# Title`;
    const result = preprocessMdx(raw);
    expect(result.content).not.toContain("export");
    expect(result.content).toContain("# Title");
  });

  it("rewrites relative image paths", () => {
    const raw = "![alt](images/test.png)";
    const result = preprocessMdx(raw, "/github/nixtla/timegpt-docs");
    expect(result.content).toContain(
      "![alt](/github/nixtla/timegpt-docs/images/test.png)"
    );
  });

  it("does not rewrite absolute image paths", () => {
    const raw = "![alt](https://example.com/test.png)";
    const result = preprocessMdx(raw, "/github/nixtla/timegpt-docs");
    expect(result.content).toContain("https://example.com/test.png");
  });

  it("does not rewrite paths starting with /", () => {
    const raw = "![alt](/absolute/path.png)";
    const result = preprocessMdx(raw, "/github/nixtla/timegpt-docs");
    expect(result.content).toContain("/absolute/path.png");
  });

  it("cleans up excessive blank lines", () => {
    const raw = "line1\n\n\n\n\nline2";
    const result = preprocessMdx(raw);
    expect(result.content).toBe("line1\n\nline2");
  });

  it("handles single-quoted frontmatter values", () => {
    const raw = `---
title: 'Single Quoted'
---

# Content`;

    const result = preprocessMdx(raw);
    expect(result.frontmatter.title).toBe("Single Quoted");
  });

  it("handles double-quoted frontmatter values", () => {
    const raw = `---
title: "Double Quoted"
---

# Content`;

    const result = preprocessMdx(raw);
    expect(result.frontmatter.title).toBe("Double Quoted");
  });

  it("rewrites relative HTML img src paths", () => {
    const raw = '<img src="images/test.png" />';
    const result = preprocessMdx(raw, "/base");
    expect(result.content).toContain('src="/base/images/test.png"');
  });

  it("does not rewrite absolute HTML img src paths", () => {
    const raw = '<img src="https://example.com/test.png" />';
    const result = preprocessMdx(raw, "/base");
    expect(result.content).toContain('src="https://example.com/test.png"');
  });

  it("does not rewrite slash-prefixed HTML img src paths", () => {
    const raw = '<img src="/absolute/test.png" />';
    const result = preprocessMdx(raw, "/base");
    expect(result.content).toContain('src="/absolute/test.png"');
  });

  it("skips image rewriting when no basePath provided", () => {
    const raw = "![alt](images/test.png)";
    const result = preprocessMdx(raw);
    expect(result.content).toContain("![alt](images/test.png)");
  });

  it("handles frontmatter lines without colons", () => {
    const raw = `---
title: Valid
invalid line without colon
---

# Content`;

    const result = preprocessMdx(raw);
    expect(result.frontmatter.title).toBe("Valid");
    expect(Object.keys(result.frontmatter)).toHaveLength(1);
  });
});
