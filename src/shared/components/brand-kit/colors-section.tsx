"use client";

import { useState } from "react";
import SectionHeader from "@/shared/components/section-header/section-header";

interface ColorSwatch {
  name: string;
  variable: string;
  lightValue: string;
  darkValue: string;
}

const primaryColors: ColorSwatch[] = [
  {
    name: "Background",
    variable: "--background",
    lightValue: "#f6f4f0",
    darkValue: "#222121",
  },
  {
    name: "Background 2",
    variable: "--background-2",
    lightValue: "#eae9e6",
    darkValue: "#272521",
  },
  {
    name: "Foreground",
    variable: "--primary",
    lightValue: "#222121",
    darkValue: "#dedddd",
  },
  {
    name: "Border",
    variable: "--border",
    lightValue: "#222121",
    darkValue: "rgba(212,212,216,0.6)",
  },
  {
    name: "Accent",
    variable: "--accent",
    lightValue: "#bfd1ff",
    darkValue: "#9187e8",
  },
];

const terminalColors: ColorSwatch[] = [
  {
    name: "Terminal Blue",
    variable: "--terminal-blue",
    lightValue: "#5063d8",
    darkValue: "#5063d8",
  },
  {
    name: "Terminal Green",
    variable: "--terminal-green",
    lightValue: "#2ba08a",
    darkValue: "#2ba08a",
  },
  {
    name: "Terminal Haze",
    variable: "--terminal-haze",
    lightValue: "#a98db6",
    darkValue: "#a98db6",
  },
  {
    name: "Terminal Deep Water",
    variable: "--terminal-deep-water",
    lightValue: "#8a94d4",
    darkValue: "#8a94d4",
  },
  {
    name: "API Status OK",
    variable: "--api-status-ok",
    lightValue: "#63ffa2",
    darkValue: "#63ffa2",
  },
];

function ColorSwatchCard({
  color,
  theme,
}: {
  color: ColorSwatch;
  theme: "light" | "dark";
}) {
  const [copied, setCopied] = useState(false);
  const value = theme === "light" ? color.lightValue : color.darkValue;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable (non-secure context or denied permission)
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="flex flex-col text-left group transition-colors hover:bg-hover border-b border-r border-border"
      data-track-event="asset_download"
      data-track-label={`color_copy_${color.variable}`}
      data-track-section="brand_kit_colors"
    >
      <div className="w-full h-20" style={{ backgroundColor: value }} />
      <div className="inner-padding py-3 flex flex-col gap-1">
        <span className="eyebrow-sm">{color.name}</span>
        <code className="text-sm text-ink-muted font-mono">
          {color.variable}
        </code>
        <span className="text-sm text-ink-muted">
          {copied ? "Copied!" : value}
        </span>
      </div>
    </button>
  );
}

export default function ColorsSection() {
  return (
    <section id="colors">
      <SectionHeader
        eyebrow="Colors"
        title="Color Palette"
        as="h2"
        size="h3"
        center={false}
      />

      {/* Light Theme */}
      <div className="mt-10 lg:mt-12">
        <p className="eyebrow-sm text-ink-muted mb-6">Light Theme</p>
        <div className="full-bleed grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 border-t border-l border-border">
          {primaryColors.map((color) => (
            <ColorSwatchCard
              key={`light-${color.variable}`}
              color={color}
              theme="light"
            />
          ))}
        </div>
      </div>

      {/* Dark Theme */}
      <div className="mt-12 lg:mt-16">
        <p className="eyebrow-sm text-ink-muted mb-6">Dark Theme</p>
        <div className="full-bleed grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 border-t border-l border-border">
          {primaryColors.map((color) => (
            <ColorSwatchCard
              key={`dark-${color.variable}`}
              color={color}
              theme="dark"
            />
          ))}
        </div>
      </div>

      {/* Terminal / Brand Colors */}
      <div className="mt-12 lg:mt-16">
        <p className="eyebrow-sm text-ink-muted mb-6">
          Brand & Terminal Colors
        </p>
        <div className="full-bleed grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 border-t border-l border-border">
          {terminalColors.map((color) => (
            <ColorSwatchCard
              key={`term-${color.variable}`}
              color={color}
              theme="light"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
