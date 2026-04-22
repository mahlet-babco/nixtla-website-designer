import SectionHeader from "@/shared/components/section-header/section-header";
import { Download } from "lucide-react";
import { Badge } from "../ui/badge";

const fonts = [
  {
    name: "NeueMontreal",
    role: "Primary",
    usage: "Headings & body text",
    weights: ["400 Book", "500 Medium"],
    specimen: "Aa Bb Cc Dd Ee Ff Gg",
    className: "font-sans",
    files: [
      { label: "Book (woff2)", href: "/fonts/PPNeueMontreal-Book.woff2" },
      { label: "Medium (woff2)", href: "/fonts/PPNeueMontreal-Medium.woff2" },
    ],
  },
  {
    name: "Supply Mono",
    role: "Functional",
    usage: "Buttons, badges, eyebrow text",
    weights: ["200 Ultralight", "400 Regular", "500 Medium"],
    specimen: "Aa Bb Cc Dd Ee Ff Gg",
    className: "font-mono",
    files: [
      {
        label: "Ultralight (woff2)",
        href: "/fonts/PPSupplyMono-Ultralight.woff2",
      },
      { label: "Regular (woff2)", href: "/fonts/PPSupplyMono-Regular.woff2" },
      { label: "Medium (woff2)", href: "/fonts/PPSupplyMono-Medium.woff2" },
    ],
  },
  {
    name: "DotGothic16",
    role: "Accent",
    usage: "Decorative display text",
    weights: ["400 Regular"],
    specimen: "Aa Bb Cc Dd Ee Ff Gg",
    className: "font-dot-gothic",
    files: [
      { label: "Regular (woff2)", href: "/fonts/DotGothic16-Regular.woff2" },
    ],
  },
];

const headingScale = [
  {
    tag: "h1" as const,
    size: "6.875rem",
    lineHeight: "92%",
    letterSpacing: "-2.2px",
    example: "Enterprise AI",
  },
  {
    tag: "h2" as const,
    size: "3.125rem",
    lineHeight: "112%",
    letterSpacing: "-0.5px",
    example: "Forecasting Engine",
  },
  {
    tag: "h3" as const,
    size: "2.375rem",
    lineHeight: "118%",
    letterSpacing: "-0.38px",
    example: "Time Series Models",
  },
  {
    tag: "h4" as const,
    size: "2rem",
    lineHeight: "122%",
    letterSpacing: "-0.1px",
    example: "Anomaly Detection",
  },
  {
    tag: "h5" as const,
    size: "1.75rem",
    lineHeight: "91%",
    letterSpacing: "0",
    example: "Real-Time Insights",
  },
];

const textStyles = [
  {
    label: "Eyebrow",
    className: "eyebrow",
    example: "SECTION TITLE",
  },
  {
    label: "Eyebrow Small",
    className: "eyebrow-sm",
    example: "LABEL TEXT",
  },
  {
    label: "Body",
    className: "",
    example:
      "Regular paragraph text used throughout the site. 16px, 130% line-height.",
  },
  {
    label: "Caption",
    className: "caption",
    example: "Supporting caption text with reduced opacity.",
  },
];

function HeadingSpecimen({
  tag,
  size,
  lineHeight,
  example,
}: {
  tag: string;
  size: string;
  lineHeight: string;
  example: string;
}) {
  const meta = (
    <div className="flex gap-4 items-baseline min-w-[200px] lg:min-w-[280px]">
      <span className="eyebrow-sm text-ink-muted">{tag}</span>
      <span className="text-sm text-ink-muted">
        {size} / {lineHeight}
      </span>
    </div>
  );

  const wrapperClass =
    "border-t border-border inner-padding py-6 lg:py-8 flex flex-col md:flex-row md:items-baseline gap-4";

  switch (tag) {
    case "h1":
      return (
        <div className={wrapperClass}>
          {meta}
          <h1 className="truncate">{example}</h1>
        </div>
      );
    case "h2":
      return (
        <div className={wrapperClass}>
          {meta}
          <h2 className="truncate">{example}</h2>
        </div>
      );
    case "h3":
      return (
        <div className={wrapperClass}>
          {meta}
          <h3 className="truncate">{example}</h3>
        </div>
      );
    case "h4":
      return (
        <div className={wrapperClass}>
          {meta}
          <h4 className="truncate">{example}</h4>
        </div>
      );
    case "h5":
      return (
        <div className={wrapperClass}>
          {meta}
          <h5 className="truncate pb-1">{example}</h5>
        </div>
      );
    default:
      return null;
  }
}

export default function TypographySection() {
  return (
    <section id="typography">
      <SectionHeader
        eyebrow="Typography"
        title="Type System"
        as="h2"
        size="h3"
        center={false}
      />

      {/* Font families */}
      <div className="full-bleed grid grid-cols-1 md:grid-cols-3 mt-10 lg:mt-12 border-t border-border">
        {fonts.map((font) => (
          <div
            key={font.name}
            className="border-b border-border inner-padding py-10 flex flex-col gap-6"
          >
            <p className="eyebrow-sm text-ink-muted">{font.role}</p>
            <p className={`text-4xl ${font.className}`}>{font.specimen}</p>
            <div className="flex flex-col gap-2">
              <p className="font-medium">{font.name}</p>
              <p className="text-ink-muted text-sm">{font.usage}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {font.weights.map((w) => (
                  <Badge key={w} variant="secondary">
                    {w}
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {font.files.map((file) => (
                  <a
                    key={file.href}
                    href={file.href}
                    download
                    className="inline-flex items-center gap-1.5 eyebrow-sm text-ink-muted hover:text-ink transition-colors"
                    data-track-event="asset_download"
                    data-track-label={`font_${file.href}`}
                    data-track-section="brand_kit_typography"
                  >
                    <Download className="w-3 h-3" />
                    {file.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Heading scale */}
      <div className="mt-16 lg:mt-20">
        <p className="eyebrow-sm text-ink-muted mb-8">Heading Scale</p>
        <div className="full-bleed flex flex-col">
          {headingScale.map((heading) => (
            <HeadingSpecimen
              key={heading.tag}
              tag={heading.tag}
              size={heading.size}
              lineHeight={heading.lineHeight}
              example={heading.example}
            />
          ))}
          <div className="border-t border-border" />
        </div>
      </div>

      {/* Additional text styles */}
      <div className="mt-16 lg:mt-20">
        <p className="eyebrow-sm text-ink-muted mb-8">Text Styles</p>
        <div className="full-bleed grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-border">
          {textStyles.map((style) => (
            <div
              key={style.label}
              className="border-b border-border inner-padding py-8 flex flex-col gap-4"
            >
              <span className="eyebrow-sm text-ink-muted">{style.label}</span>
              <p className={style.className}>{style.example}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
