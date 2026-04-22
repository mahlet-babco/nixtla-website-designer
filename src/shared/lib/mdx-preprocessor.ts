/**
 * Preprocesses raw MDX content for rendering with Streamdown.
 * Strips frontmatter, converts MDX component tags to HTML div elements
 * with data-component attributes, and rewrites image paths.
 */

interface PreprocessedMdx {
  content: string;
  frontmatter: Record<string, string>;
}

/** Extract YAML frontmatter from MDX content */
function extractFrontmatter(raw: string): {
  frontmatter: Record<string, string>;
  body: string;
} {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: raw };

  const frontmatter: Record<string, string> = {};
  const lines = match[1].split("\n");
  for (const line of lines) {
    const colonIndex = line.indexOf(":");
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim();
      let value = line.slice(colonIndex + 1).trim();
      // Remove surrounding quotes
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      frontmatter[key] = value;
    }
  }
  return { frontmatter, body: match[2] };
}

/** Convert MDX component tags to HTML divs with data attributes */
function convertMdxComponents(content: string): string {
  // Self-closing MDX components: <Component prop="val" />
  content = content.replace(
    /<([A-Z]\w*)([^>]*?)\/>/g,
    (_, name, attrs) => {
      const dataAttrs = parseAttrsToData(name, attrs);
      return `<div ${dataAttrs}></div>`;
    }
  );

  // Opening MDX components: <Component prop="val">
  content = content.replace(
    /<([A-Z]\w*)([^>]*)>/g,
    (_, name, attrs) => {
      const dataAttrs = parseAttrsToData(name, attrs);
      return `<div ${dataAttrs}>`;
    }
  );

  // Closing MDX components: </Component>
  content = content.replace(/<\/([A-Z]\w*)>/g, "</div>");

  return content;
}

/** Parse JSX attributes to data-* attributes */
function parseAttrsToData(componentName: string, attrs: string): string {
  const parts = [`data-component="${componentName.toLowerCase()}"`];

  // Match key="value", key='value', key={value}, or key={N}
  const attrRegex = /(\w+)=(?:"([^"]*)"|'([^']*)'|\{([^}]*)\})/g;
  let match;
  while ((match = attrRegex.exec(attrs)) !== null) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? match[4];
    parts.push(`data-${key.toLowerCase()}="${value}"`);
  }

  return parts.join(" ");
}

/** Rewrite image paths to absolute paths */
function rewriteImagePaths(
  content: string,
  basePath: string
): string {
  // Markdown images: ![alt](path)
  content = content.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (full, alt, src) => {
      if (src.startsWith("http") || src.startsWith("/")) return full;
      return `![${alt}](${basePath}/${src})`;
    }
  );

  // HTML img tags: <img src="path" />
  content = content.replace(
    /src="([^"]+)"/g,
    (full, src) => {
      if (src.startsWith("http") || src.startsWith("/")) return full;
      return `src="${basePath}/${src}"`;
    }
  );

  return content;
}

/** Remove import statements (common in MDX files) */
function removeImports(content: string): string {
  return content.replace(/^import\s+.*$/gm, "");
}

/** Remove export statements (common in MDX files) */
function removeExports(content: string): string {
  return content.replace(/^export\s+(default\s+)?.*$/gm, "");
}

export function preprocessMdx(
  raw: string,
  imageBasePath: string = ""
): PreprocessedMdx {
  const { frontmatter, body } = extractFrontmatter(raw);

  let content = body;
  content = removeImports(content);
  content = removeExports(content);
  content = convertMdxComponents(content);
  if (imageBasePath) {
    content = rewriteImagePaths(content, imageBasePath);
  }

  // Clean up excessive blank lines
  content = content.replace(/\n{3,}/g, "\n\n").trim();

  return { content, frontmatter };
}
