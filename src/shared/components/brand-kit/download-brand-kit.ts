/**
 * Brand Kit Download Utility
 *
 * Generates a comprehensive brand kit ZIP containing:
 * - Brand Guidelines PDF (programmatically generated)
 * - Logo SVGs (light + dark, full + icon)
 * - Font files (NeueMontreal, Supply, DotGothic16)
 * - Background textures
 */

import type { jsPDF as JsPDFType } from "jspdf";

// ── Asset manifest ─────────────────────────────────────────────────────────────

const LOGOS = [
  { path: "/img/logo/full-black.svg", filename: "logos/nixtla-full-black.svg" },
  { path: "/img/logo/full-white.svg", filename: "logos/nixtla-full-white.svg" },
  { path: "/img/logo/icon-black.svg", filename: "logos/nixtla-icon-black.svg" },
  { path: "/img/logo/icon-white.svg", filename: "logos/nixtla-icon-white.svg" },
];

const FONTS = [
  {
    path: "/fonts/PPNeueMontreal-Book.woff2",
    filename: "fonts/PPNeueMontreal-Book.woff2",
  },
  {
    path: "/fonts/PPNeueMontreal-Medium.woff2",
    filename: "fonts/PPNeueMontreal-Medium.woff2",
  },
  {
    path: "/fonts/PPSupplyMono-Ultralight.woff2",
    filename: "fonts/PPSupplyMono-Ultralight.woff2",
  },
  {
    path: "/fonts/PPSupplyMono-Regular.woff2",
    filename: "fonts/PPSupplyMono-Regular.woff2",
  },
  {
    path: "/fonts/PPSupplyMono-Medium.woff2",
    filename: "fonts/PPSupplyMono-Medium.woff2",
  },
  {
    path: "/fonts/DotGothic16-Regular.woff2",
    filename: "fonts/DotGothic16-Regular.woff2",
  },
];

const BACKGROUNDS = [
  "bg-01",
  "bg-02",
  "bg-03",
  "bg-04",
  "bg-05",
  "bg-08",
  "bg-09",
  "bg-10",
  "bg-11",
  "bg-12",
  "bg-13",
  "bg-14",
  "bg-15",
  "bg-16",
  "bg-17",
  "bg-chat",
  "bg-chat-dark",
  "bg-terminal",
  "bg-terminal-dark",
  "bg-carousel-1",
  "bg-carousel-2",
  "bg-carousel-3",
  "bg-use-case-1",
  "bg-use-case-2",
  "bg-use-case-3",
].map((name) => ({
  path: `/img/backgrounds/${name}.webp`,
  filename: `backgrounds/${name}.webp`,
}));

// ── Color data for PDF ──────────────────────────────────────────────────────────

interface ColorEntry {
  name: string;
  variable: string;
  lightHex: string;
  darkHex: string;
}

const PRIMARY_COLORS: ColorEntry[] = [
  {
    name: "Background",
    variable: "--background",
    lightHex: "#f6f4f0",
    darkHex: "#222121",
  },
  {
    name: "Background 2",
    variable: "--background-2",
    lightHex: "#eae9e6",
    darkHex: "#272521",
  },
  {
    name: "Foreground",
    variable: "--primary",
    lightHex: "#222121",
    darkHex: "#dedddd",
  },
  {
    name: "Border",
    variable: "--border",
    lightHex: "#222121",
    darkHex: "rgba(212,212,216,0.6)",
  },
  {
    name: "Accent",
    variable: "--accent",
    lightHex: "#bfd1ff",
    darkHex: "#9187e8",
  },
];

const TERMINAL_COLORS: ColorEntry[] = [
  {
    name: "Terminal Blue",
    variable: "--terminal-blue",
    lightHex: "#5063d8",
    darkHex: "#5063d8",
  },
  {
    name: "Terminal Green",
    variable: "--terminal-green",
    lightHex: "#2ba08a",
    darkHex: "#2ba08a",
  },
  {
    name: "Terminal Haze",
    variable: "--terminal-haze",
    lightHex: "#a98db6",
    darkHex: "#a98db6",
  },
  {
    name: "Terminal Deep Water",
    variable: "--terminal-deep-water",
    lightHex: "#8a94d4",
    darkHex: "#8a94d4",
  },
  {
    name: "API Status OK",
    variable: "--api-status-ok",
    lightHex: "#63ffa2",
    darkHex: "#63ffa2",
  },
];

// ── Heading scale for PDF ───────────────────────────────────────────────────────

const HEADING_SCALE = [
  {
    tag: "h1",
    size: "6.875rem (110px)",
    lineHeight: "92%",
    letterSpacing: "-2.2px",
  },
  {
    tag: "h2",
    size: "3.125rem (50px)",
    lineHeight: "112%",
    letterSpacing: "-0.5px",
  },
  {
    tag: "h3",
    size: "2.375rem (38px)",
    lineHeight: "118%",
    letterSpacing: "-0.38px",
  },
  {
    tag: "h4",
    size: "2rem (32px)",
    lineHeight: "122%",
    letterSpacing: "-0.1px",
  },
  { tag: "h5", size: "1.75rem (28px)", lineHeight: "91%", letterSpacing: "0" },
];

// ── PDF helpers ─────────────────────────────────────────────────────────────────

function colorToRgb(color: string): [number, number, number] {
  // Handle rgba(r,g,b,a) format
  const rgbaMatch = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbaMatch) {
    return [Number(rgbaMatch[1]), Number(rgbaMatch[2]), Number(rgbaMatch[3])];
  }
  // Handle hex (#RRGGBB or #RRGGBBAA)
  const clean = color.replace("#", "");
  return [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16),
  ];
}

function addPageHeader(doc: JsPDFType, title: string, y: number): number {
  doc.setFontSize(24);
  doc.setTextColor(34, 33, 33);
  doc.text(title, 30, y);
  doc.setDrawColor(34, 33, 33);
  doc.setLineWidth(0.5);
  doc.line(30, y + 4, 180, y + 4);
  return y + 16;
}

function addSectionLabel(doc: JsPDFType, label: string, y: number): number {
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(label.toUpperCase(), 30, y);
  return y + 8;
}

// ── PDF generation ──────────────────────────────────────────────────────────────

async function generateBrandKitPDF(): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = 210;

  // ── Cover page ──────────────────────────────────────────────────────────────
  doc.setFillColor(34, 33, 33);
  doc.rect(0, 0, pageW, 297, "F");

  // Load and embed the white logo on cover
  try {
    const logoRes = await fetch("/img/logo/full-white.svg");
    const logoSvg = await logoRes.text();
    const svgBlob = new Blob([logoSvg], { type: "image/svg+xml" });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("SVG failed to load"));
      img.src = svgUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(img, 0, 0, 480, 160);
      const logoDataUrl = canvas.toDataURL("image/png");
      doc.addImage(logoDataUrl, "PNG", 30, 80, 100, 33);
    }
    URL.revokeObjectURL(svgUrl);
  } catch {
    // Fallback: text-only title
    doc.setFontSize(40);
    doc.setTextColor(246, 244, 240);
    doc.text("NIXTLA", 30, 100);
  }

  doc.setFontSize(40);
  doc.setTextColor(246, 244, 240);
  doc.text("Brand Kit", 30, 140);

  doc.setFontSize(12);
  doc.setTextColor(180, 180, 180);
  doc.text("Brand guidelines and asset reference", 30, 155);

  const date = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
  });
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(date, 30, 275);
  doc.text("nixtla.io/brand-kit", 30, 282);

  // ── Logos page ──────────────────────────────────────────────────────────────
  doc.addPage();
  let y = addPageHeader(doc, "Logos", 30);

  const logoInfo = [
    {
      label: "Full Logo — Light",
      file: "nixtla-full-black.svg",
      bg: "#f6f4f0",
    },
    { label: "Full Logo — Dark", file: "nixtla-full-white.svg", bg: "#222121" },
    { label: "Icon — Light", file: "nixtla-icon-black.svg", bg: "#f6f4f0" },
    { label: "Icon — Dark", file: "nixtla-icon-white.svg", bg: "#222121" },
  ];

  for (const logo of logoInfo) {
    const [r, g, b] = colorToRgb(logo.bg);
    doc.setFillColor(r, g, b);
    doc.rect(30, y, 60, 25, "F");

    doc.setFontSize(10);
    doc.setTextColor(34, 33, 33);
    doc.text(logo.label, 96, y + 10);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`File: ${logo.file}`, 96, y + 16);

    y += 32;
  }

  y += 5;
  y = addSectionLabel(doc, "Usage Guidelines", y);

  const rules = [
    "[01] Clear Space — Maintain minimum clear space equal to the height of the 'N' in Nixtla.",
    "[02] Minimum Size — Full logo: 120px wide minimum. Icon: 32px minimum.",
    "[03] Don'ts — Do not stretch, rotate, recolor, add effects, or place on busy backgrounds.",
  ];

  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  for (const rule of rules) {
    doc.text(rule, 30, y, { maxWidth: 150 });
    y += 10;
  }

  // ── Typography page ─────────────────────────────────────────────────────────
  doc.addPage();
  y = addPageHeader(doc, "Typography", 30);

  y = addSectionLabel(doc, "Font Families", y);

  const fontFamilies = [
    {
      name: "NeueMontreal",
      role: "Primary",
      usage: "Headings & body text",
      weights: "400 Book, 500 Medium",
    },
    {
      name: "Supply Mono",
      role: "Functional",
      usage: "Buttons, badges, eyebrow text",
      weights: "200 Ultralight, 400 Regular, 500 Medium",
    },
    {
      name: "DotGothic16",
      role: "Accent",
      usage: "Decorative display text",
      weights: "400 Regular",
    },
  ];

  for (const font of fontFamilies) {
    doc.setFontSize(13);
    doc.setTextColor(34, 33, 33);
    doc.text(font.name, 30, y);
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(`${font.role} — ${font.usage}`, 30, y + 6);
    doc.text(`Weights: ${font.weights}`, 30, y + 11);
    y += 20;
  }

  y += 5;
  y = addSectionLabel(doc, "Heading Scale", y);

  for (const h of HEADING_SCALE) {
    doc.setFontSize(10);
    doc.setTextColor(34, 33, 33);
    doc.text(h.tag.toUpperCase(), 30, y);
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(
      `${h.size}  |  line-height: ${h.lineHeight}  |  letter-spacing: ${h.letterSpacing}`,
      48,
      y
    );
    y += 8;
  }

  y += 5;
  y = addSectionLabel(doc, "Text Styles", y);

  const textStyles = [
    { label: "Eyebrow", desc: "Supply font, uppercase, 1rem" },
    { label: "Eyebrow Small", desc: "Supply font, uppercase, 0.84375rem" },
    { label: "Body", desc: "NeueMontreal, 16px, 130% line-height" },
    { label: "Caption", desc: "Reduced opacity, supporting text" },
  ];

  for (const ts of textStyles) {
    doc.setFontSize(10);
    doc.setTextColor(34, 33, 33);
    doc.text(ts.label, 30, y);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(ts.desc, 70, y);
    y += 7;
  }

  // ── Colors page ─────────────────────────────────────────────────────────────
  doc.addPage();
  y = addPageHeader(doc, "Color Palette", 30);

  // Light theme colors
  y = addSectionLabel(doc, "Light Theme", y);
  for (const c of PRIMARY_COLORS) {
    const [r, g, b] = colorToRgb(c.lightHex);
    doc.setFillColor(r, g, b);
    doc.rect(30, y - 4, 14, 8, "F");
    doc.setDrawColor(200, 200, 200);
    doc.rect(30, y - 4, 14, 8, "S");

    doc.setFontSize(10);
    doc.setTextColor(34, 33, 33);
    doc.text(c.name, 48, y);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`${c.variable}  →  ${c.lightHex}`, 48, y + 5);
    y += 14;
  }

  // Dark theme colors
  y += 4;
  y = addSectionLabel(doc, "Dark Theme", y);
  for (const c of PRIMARY_COLORS) {
    const [r, g, b] = colorToRgb(c.darkHex);
    doc.setFillColor(r, g, b);
    doc.rect(30, y - 4, 14, 8, "F");
    doc.setDrawColor(200, 200, 200);
    doc.rect(30, y - 4, 14, 8, "S");

    doc.setFontSize(10);
    doc.setTextColor(34, 33, 33);
    doc.text(c.name, 48, y);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`${c.variable}  →  ${c.darkHex}`, 48, y + 5);
    y += 14;
  }

  // Terminal / brand colors (new page if needed)
  if (y > 230) {
    doc.addPage();
    y = 30;
  }
  y += 4;
  y = addSectionLabel(doc, "Brand & Terminal Colors", y);
  for (const c of TERMINAL_COLORS) {
    const [r, g, b] = colorToRgb(c.lightHex);
    doc.setFillColor(r, g, b);
    doc.rect(30, y - 4, 14, 8, "F");
    doc.setDrawColor(200, 200, 200);
    doc.rect(30, y - 4, 14, 8, "S");

    doc.setFontSize(10);
    doc.setTextColor(34, 33, 33);
    doc.text(c.name, 48, y);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`${c.variable}  →  ${c.lightHex}`, 48, y + 5);
    y += 14;
  }

  // ── Spacing page ────────────────────────────────────────────────────────────
  doc.addPage();
  y = addPageHeader(doc, "Spacing & Layout", 30);

  y = addSectionLabel(doc, "Spacing Scale (Tailwind)", y);

  const spacingTokens = [
    { token: "gap-2 / p-2", value: "0.5rem (8px)" },
    { token: "gap-3 / p-3", value: "0.75rem (12px)" },
    { token: "gap-4 / p-4", value: "1rem (16px)" },
    { token: "gap-6 / p-6", value: "1.5rem (24px)" },
    { token: "gap-8 / p-8", value: "2rem (32px)" },
    { token: "gap-10 / p-10", value: "2.5rem (40px)" },
    { token: "gap-12 / p-12", value: "3rem (48px)" },
    { token: "gap-16 / p-16", value: "4rem (64px)" },
    { token: "gap-20 / p-20", value: "5rem (80px)" },
  ];

  for (const sp of spacingTokens) {
    doc.setFontSize(9);
    doc.setTextColor(34, 33, 33);
    doc.text(sp.token, 30, y);
    doc.setTextColor(120, 120, 120);
    doc.text(sp.value, 80, y);
    y += 7;
  }

  y += 8;
  y = addSectionLabel(doc, "Design Rules", y);

  const designRules = [
    "[01] No rounded corners — Sharp edges on cards, containers, and sections.",
    "[02] Full-bleed grids — Content bleeds to viewport edges with bordered cells.",
    "[03] Inner padding — Consistent inner-padding utility for content within full-bleed grids.",
    "[04] Border dividers — Use border-border for all visual separators.",
  ];

  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  for (const rule of designRules) {
    doc.text(rule, 30, y, { maxWidth: 150 });
    y += 10;
  }

  // ── Backgrounds reference ───────────────────────────────────────────────────
  y += 8;
  y = addSectionLabel(doc, "Background Assets", y);

  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(
    "All background textures are included in the /backgrounds folder.",
    30,
    y
  );
  y += 6;
  doc.text("Available categories:", 30, y);
  y += 6;

  const bgCategories = [
    "General (bg-01 through bg-05, bg-08 through bg-17) — Abstract textures and patterns",
    "Chat & Terminal — UI simulation backgrounds",
    "Carousel — Slideshow background variants",
    "Use Cases — Industry-specific backgrounds",
  ];

  for (const cat of bgCategories) {
    doc.text(`  •  ${cat}`, 30, y, { maxWidth: 150 });
    y += 7;
  }

  return doc.output("blob");
}

// ── ZIP generation ──────────────────────────────────────────────────────────────

export async function downloadBrandKitZip(
  onProgress?: (step: string) => void
): Promise<void> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  // 1. Generate and add PDF
  onProgress?.("Generating brand guidelines PDF…");
  const pdfBlob = await generateBrandKitPDF();
  zip.file("Nixtla-Brand-Guidelines.pdf", pdfBlob);

  // 2. Add logos
  onProgress?.("Collecting logos…");
  await Promise.all(
    LOGOS.map(async ({ path, filename }) => {
      try {
        const res = await fetch(path);
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
        const blob = await res.blob();
        zip.file(filename, blob);
      } catch {
        // Skip files that fail to fetch
      }
    })
  );

  // 3. Add fonts
  onProgress?.("Collecting fonts…");
  await Promise.all(
    FONTS.map(async ({ path, filename }) => {
      try {
        const res = await fetch(path);
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
        const blob = await res.blob();
        zip.file(filename, blob);
      } catch {
        // Skip files that fail to fetch
      }
    })
  );

  // 4. Add backgrounds
  onProgress?.("Collecting backgrounds…");
  await Promise.all(
    BACKGROUNDS.map(async ({ path, filename }) => {
      try {
        const res = await fetch(path);
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
        const blob = await res.blob();
        zip.file(filename, blob);
      } catch {
        // Skip files that fail to fetch
      }
    })
  );

  // 5. Generate and download ZIP
  onProgress?.("Building ZIP archive…");
  const content = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(content);
  const a = document.createElement("a");
  a.href = url;
  a.download = "nixtla-brand-kit.zip";
  a.click();
  URL.revokeObjectURL(url);
}
