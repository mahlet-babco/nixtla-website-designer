import SectionHeader from "@/shared/components/section-header/section-header";
import StatsList from "../stats-list/stats-list";

const spacingBreakpoints = [
  {
    breakpoint: "Mobile (<768px)",
    sectionPx: "0.75rem (12px)",
    innerPx: "0.75rem (12px)",
    verticalPy: "py-10 (2.5rem)",
  },
  {
    breakpoint: "Tablet (768px+)",
    sectionPx: "1.25rem (20px)",
    innerPx: "1.25rem (20px)",
    verticalPy: "py-13 (3.25rem)",
  },
  {
    breakpoint: "Desktop (1024px+)",
    sectionPx: "1.875rem (30px)",
    innerPx: "1.875rem (30px)",
    verticalPy: "py-16 (4rem)",
  },
  {
    breakpoint: "Wide (1280px+)",
    sectionPx: "1.875rem (30px)",
    innerPx: "1.875rem (30px)",
    verticalPy: "py-20 (5rem)",
  },
];

const designRules = [
  {
    keyResult: "01",
    title: "No Rounded Corners",
    description:
      "The design system uses sharp corners on all cards, containers, and sections. The only exceptions are small UI primitives (pills, avatars, form inputs).",
  },
  {
    keyResult: "02",
    title: "Border-Only Design",
    description:
      "Dividers and cell boundaries use 1px solid borders with the semantic border-border color token. No shadows or gradients on structural elements.",
  },
  {
    keyResult: "03",
    title: "Full-Bleed Sections",
    description:
      "Content grids extend to viewport edges using the full-bleed utility. Inner content re-aligns using inner-padding.",
  },
  {
    keyResult: "04",
    title: "Semantic Colors Only",
    description:
      "Use CSS variable-based color tokens (bg-canvas, text-ink, border-border) instead of raw Tailwind color classes.",
  },
];

export default function SpacingSection() {
  return (
    <section id="spacing">
      <SectionHeader
        eyebrow="Spacing"
        title="Spacing & Layout"
        as="h2"
        size="h3"
        center={false}
      />

      {/* Spacing table - wrapped for mobile horizontal scroll */}
      <div className="full-bleed mt-10 lg:mt-12 overflow-x-auto">
        <div className="min-w-[600px]">
          {/* Header row */}
          <div className="grid grid-cols-4 border-t border-b border-border inner-padding py-4">
            {[
              "Breakpoint",
              "Section Padding",
              "Inner Padding",
              "Vertical Padding",
            ].map((header) => (
              <span key={header} className="eyebrow-sm text-ink-muted">
                {header}
              </span>
            ))}
          </div>
          {/* Data rows */}
          {spacingBreakpoints.map((row) => (
            <div
              key={row.breakpoint}
              className="grid grid-cols-4 border-b border-border inner-padding py-4"
            >
              <span className="font-medium">{row.breakpoint}</span>
              <span className="text-ink-muted font-mono text-sm">
                {row.sectionPx}
              </span>
              <span className="text-ink-muted font-mono text-sm">
                {row.innerPx}
              </span>
              <span className="text-ink-muted font-mono text-sm">
                {row.verticalPy}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Design rules */}
      <div className="mt-16 lg:mt-20">
        <p className="eyebrow-sm text-ink-muted mb-8">Design Rules</p>
        <StatsList
          stats={designRules}
          cols="grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
        />
      </div>
    </section>
  );
}
