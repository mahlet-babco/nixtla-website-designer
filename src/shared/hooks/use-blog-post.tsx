"use client";

import { useEffect, useMemo } from "react";
import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/core";
import python from "highlight.js/lib/languages/python";
import bash from "highlight.js/lib/languages/bash";
import sql from "highlight.js/lib/languages/sql";
import "highlight.js/styles/atom-one-dark.css";
import { marked, type Tokens } from "marked";
import markedKatex from "marked-katex-extension";
import { useTheme } from "@/shared/context/theme-provider-context";
import { normalizeChartKey, slugify } from "@/shared/utils/slugify";
import BlogPostCharts from "@/shared/components/blog/blogCharts/blog-post-charts";
import MultipleCharts from "@/shared/components/blog/blogCharts/charts/multiple-charts";
import { CHART_DEFAULTS } from "@/shared/components/blog/blogCharts/config/chart-defaults";

hljs.registerLanguage("python", python);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("sql", sql);

interface ArticleData {
  content: string;
  publication_date: string;
  title?: string;
  description?: string;
  author_name?: string;
  author_image?: string;
  author_position?: string;
  readTimeMinutes?: number;
  charts?: Record<string, any>;
  chartMultiples?: Record<string, any>;
  [key: string]: unknown;
}

interface SeriesEntry {
  id: string;
  name: string;
  displayName: string;
  color: string;
}

const renderer = {
  heading(token: Tokens.Heading) {
    const text = token.text;
    const depth = token.depth;

    if (depth === 2 || depth === 3) {
      const id = slugify(text);
      return `<h${depth} id="${id}">${text}</h${depth}>`;
    }
    return `<h${depth}>${text}</h${depth}>`;
  },
};

marked.use({ renderer });
marked.use(
  markedKatex({
    throwOnError: false,
    nonStandard: true,
  })
);

// Removed inefficient hash function - using index keys for static content

const useBlogPost = (articleData: ArticleData | null) => {
  const { theme } = useTheme();

  const article = useMemo(() => {
    if (!articleData || !articleData.content) return null;

    const fixedContent = articleData.content.replace(
      /\/images\//g,
      `${process.env.NEXT_PUBLIC_BLOG_URL}/images/`
    );

    const [year, month, day] = articleData.publication_date.split("-");
    const publicationDateFormatted = new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    ).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

    return {
      ...articleData,
      content: fixedContent,
      publicationDateFormatted,
    };
  }, [articleData]);

  const content = article?.content || "";

  const charts = useMemo(
    () => articleData?.charts || {},
    [articleData?.charts]
  );

  const chartMultiples = useMemo(
    () => articleData?.chartMultiples || {},
    [articleData?.chartMultiples]
  );

  useEffect(() => {
    const prevLink = document.getElementById("hljs-theme");
    if (prevLink) prevLink.remove();

    const link = document.createElement("link");
    link.id = "hljs-theme";
    link.rel = "stylesheet";
    link.type = "text/css";
    link.href =
      theme === "dark"
        ? "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.7.0/styles/atom-one-dark.min.css"
        : "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.7.0/styles/atom-one-light.min.css";

    document.head.appendChild(link);

    return () => {
      const linkToRemove = document.getElementById("hljs-theme");
      if (linkToRemove) {
        linkToRemove.remove();
      }
    };
  }, [theme]);

  useEffect(() => {
    if (content) hljs.highlightAll();
  }, [content, charts, chartMultiples]);

  const defaultColors = useMemo(() => CHART_DEFAULTS.DEFAULT_COLORS || [], []);

  const chartMultipleSeriesMap = useMemo(() => {
    const seriesMapByChartId: Record<string, SeriesEntry[]> = {};

    Object.entries(chartMultiples).forEach(
      ([chartId, chartMultiple]: [string, any]) => {
        const legendConfig = chartMultiple?.legendConfig;

        if (
          legendConfig?.displaySeries &&
          Array.isArray(legendConfig.displaySeries)
        ) {
          seriesMapByChartId[chartId] = legendConfig.displaySeries.map(
            (series: any, idx: number) => {
              if (typeof series === "object" && series !== null) {
                return {
                  id: series.id || series.name,
                  name: series.name,
                  displayName: series.displayName || series.name,
                  color:
                    series.color ||
                    defaultColors[idx % defaultColors.length] ||
                    CHART_DEFAULTS.FALLBACK_COLOR,
                };
              }

              return {
                id: series,
                name: series,
                displayName: series,
                color:
                  defaultColors[idx % defaultColors.length] ||
                  CHART_DEFAULTS.FALLBACK_COLOR,
              };
            }
          );

          return;
        }

        const innerCharts = chartMultiple?.charts || [];
        const allSeries = innerCharts.flatMap(
          (chart: any) => chart.series || []
        );
        const groupedByName: Record<string, SeriesEntry> = {};

        allSeries.forEach((series: any) => {
          const rawName = series.name || series.column;
          if (!rawName) return;

          const normalizedName = normalizeChartKey(rawName);

          if (!groupedByName[normalizedName]) {
            groupedByName[normalizedName] = {
              id: normalizedName,
              name: normalizedName,
              displayName: series.displayName || rawName,
              color: series.color,
            };
          }
        });

        const seriesArray = Object.values(groupedByName);

        seriesMapByChartId[chartId] = seriesArray.map((serie, idx) => ({
          ...serie,
          color:
            serie.color ||
            defaultColors[idx % defaultColors.length] ||
            CHART_DEFAULTS.FALLBACK_COLOR,
        }));
      }
    );

    return seriesMapByChartId;
  }, [chartMultiples, defaultColors]);

  const renderedContent = useMemo(() => {
    if (!content) return null;

    const rawHtml = marked.parse(content) as string;
    // DOMPurify requires the browser DOM — skip sanitization during SSR.
    // Blog content comes from a trusted CMS; the client re-runs this memo
    // after hydration and sanitizes at that point.
    const sanitized =
      typeof window === "undefined"
        ? rawHtml
        : DOMPurify.sanitize(rawHtml, {
            ADD_TAGS: ["iframe"],
            ADD_ATTR: ["allowfullscreen", "frameborder", "loading", "allow"],
          });
    // Wrap each <table> in a scrollable container so wide tables scroll
    // instead of overflowing the page, while narrow tables stay full-width.
    const htmlContent = sanitized.replace(
      /<table[\s\S]*?<\/table>/g,
      (match) => `<div class="table-scroll-wrapper">${match}</div>`
    );
    const parts = htmlContent.split(/(\{\{CHART(?:_MULTIPLE)?:[^}]+\}\})/g);

    return (
      <>
        {parts.map((part, index) => {
          const chartMatch = part.match(/\{\{CHART:([^}]+)\}\}/);

          if (chartMatch) {
            const chartId = chartMatch[1];
            const chartData = charts[chartId];

            if (!chartData) return null;

            const isHorizontalBarChart =
              chartData?.series?.some(
                (series: any) => series.type === "bar" && series.horizontal
              ) || false;

            return (
              <div className="my-8" key={`chart-${chartId}-${index}`}>
                <BlogPostCharts
                  chartConfig={chartData}
                  verticalBarChart={isHorizontalBarChart}
                />
              </div>
            );
          }

          const chartMultipleMatch = part.match(
            /\{\{CHART_MULTIPLE:([^}]+)\}\}/
          );

          if (chartMultipleMatch) {
            const chartId = chartMultipleMatch[1];
            const multiChartData = chartMultiples[chartId];
            if (!multiChartData) return null;

            const {
              columns,
              charts: innerCharts = [],
              xAxis,
              yAxis,
              title,
              data,
            } = multiChartData;

            const uniqueSeries = chartMultipleSeriesMap[chartId] || [];

            return (
              <MultipleCharts
                key={`chart-multiple-${chartId}-${index}`}
                title={title}
                uniqueSeries={uniqueSeries}
                innerCharts={innerCharts}
                columns={columns}
                data={data}
                xAxis={xAxis}
                yAxis={yAxis}
              />
            );
          }

          if (part.trim()) {
            return (
              <div
                key={`content-${index}`}
                dangerouslySetInnerHTML={{ __html: part }}
                className="wrap-break-words article-content"
              />
            );
          }

          return null;
        })}
      </>
    );
  }, [content, charts, chartMultiples, chartMultipleSeriesMap]);

  return {
    article,
    content,
    charts,
    chartMultiples,
    renderedContent,
  };
};

export default useBlogPost;
