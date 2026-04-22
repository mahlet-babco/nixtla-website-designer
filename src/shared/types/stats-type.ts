/**
 * StatsType — Data shape for a single cell in the StatsList grid.
 *
 * Visual anatomy (rendered by stats-list.tsx):
 *   keyResult + keyResultCaption   ← large DotGothic number + lowercase label
 *   title                          ← medium-weight line below the number
 *   description                    ← body text (supports HTML via dangerouslySetInnerHTML)
 *
 * DO NOT pass icons, images, or React nodes — the component renders
 * plain text only. Use keyResult for a short number/label (e.g. "[01]",
 * "642+", "$5M") and keyResultCaption for the unit/category next to it.
 */
export interface StatsType {
  /** Large display value — number, bracket index, or short label (e.g. "[01]", "148k", "$5M") */
  keyResult?: string;
  /** Lowercase label rendered next to keyResult (e.g. "downloads", "Funding") */
  keyResultCaption?: string;
  /** Secondary title below the key result line */
  title?: string;
  /** Body text — supports inline HTML */
  description?: string;
}
