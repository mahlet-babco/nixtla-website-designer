"use client";

/**
 * CopyCodeBlocks — Injects a "copy to clipboard" button into every
 * <pre> block inside .article-content containers.
 *
 * Works with dangerouslySetInnerHTML content because it operates
 * on the DOM after render via useEffect.
 *
 * Mount once in the blog layout or page — it observes the DOM and
 * handles dynamically added code blocks too.
 */

import { useEffect } from "react";

const COPIED_TIMEOUT = 2000;
const BUTTON_CLASS = "copy-code-btn";

/** SVG icon strings to avoid bundling lucide for a tiny DOM-injected button */
const COPY_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
const CHECK_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;

function addCopyButton(pre: HTMLPreElement) {
  if (pre.querySelector(`.${BUTTON_CLASS}`)) return;

  // Make pre relative so the button can be positioned
  pre.style.position = "relative";

  const btn = document.createElement("button");
  btn.className = BUTTON_CLASS;
  btn.setAttribute("aria-label", "Copy to clipboard");
  btn.innerHTML = COPY_ICON;

  btn.addEventListener("click", () => {
    const code = pre.querySelector("code");
    const text = code?.textContent ?? pre.textContent ?? "";

    navigator.clipboard.writeText(text).then(() => {
      btn.innerHTML = CHECK_ICON;
      btn.setAttribute("aria-label", "Copied");
      setTimeout(() => {
        btn.innerHTML = COPY_ICON;
        btn.setAttribute("aria-label", "Copy to clipboard");
      }, COPIED_TIMEOUT);
    });
  });

  pre.appendChild(btn);
}

export default function CopyCodeBlocks() {
  useEffect(() => {
    // Process all existing <pre> blocks
    const processAll = () => {
      document
        .querySelectorAll<HTMLPreElement>(".article-content pre")
        .forEach(addCopyButton);
    };

    processAll();

    // Observe for dynamically added content
    const observer = new MutationObserver(processAll);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  return null;
}
