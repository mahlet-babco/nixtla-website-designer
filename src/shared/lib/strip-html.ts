/**
 * Strip all HTML tags from a string, returning plain text.
 *
 * This is used for rendering story descriptions as plain text
 * instead of dangerouslySetInnerHTML, eliminating XSS risk from
 * CMS/JSON data sources that contain HTML markup.
 */
export function stripHtml(html: string): string {
  let result = html;
  let previous: string;
  do {
    previous = result;
    result = result.replace(/<[^>]*>/g, "");
  } while (result !== previous);
  return result.replace(/\s+/g, " ").trim();
}

/**
 * Extract the first paragraph from a story's company overview,
 * stripping all HTML for safe rendering as plain text.
 */
export function storyDescription(story: {
  companyOverview: { paragraphs: string[] };
}): string {
  return stripHtml(story.companyOverview.paragraphs[0] ?? "");
}
