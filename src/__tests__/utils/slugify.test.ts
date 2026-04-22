import { describe, it, expect } from "vitest";
import {
  slugify,
  toTitleCase,
  normalizeChartKey,
} from "@/shared/utils/slugify";

describe("slugify", () => {
  it("converts spaces to hyphens", () => {
    expect(slugify("hello world")).toBe("hello-world");
  });

  it("converts to lowercase", () => {
    expect(slugify("Hello World")).toBe("hello-world");
  });

  it("removes special characters", () => {
    expect(slugify("hello! @world#")).toBe("hello-world");
  });

  it("collapses duplicate hyphens", () => {
    expect(slugify("hello   world")).toBe("hello-world");
  });

  it("strips leading hyphens", () => {
    expect(slugify("  hello")).toBe("hello");
  });

  it("strips trailing hyphens", () => {
    expect(slugify("hello  ")).toBe("hello");
  });

  it("handles multiple spaces and special chars", () => {
    expect(slugify("  Hello,  World!  ")).toBe("hello-world");
  });

  it("handles empty string", () => {
    expect(slugify("")).toBe("");
  });

  it("handles string with only special chars", () => {
    expect(slugify("!@#$%^&*")).toBe("");
  });

  it("preserves hyphens", () => {
    expect(slugify("already-slugified")).toBe("already-slugified");
  });

  it("preserves underscores", () => {
    expect(slugify("with_underscores")).toBe("with_underscores");
  });

  it("handles numbers", () => {
    expect(slugify("version 2.0")).toBe("version-20");
  });

  it("handles accented characters", () => {
    // Accented chars are removed by the regex [^\w\-]
    expect(slugify("café")).toBe("caf");
  });
});

describe("toTitleCase", () => {
  it("converts underscore-separated words", () => {
    expect(toTitleCase("hello_world")).toBe("Hello World");
  });

  it("converts hyphen-separated words", () => {
    expect(toTitleCase("hello-world")).toBe("Hello World");
  });

  it("converts camelCase", () => {
    expect(toTitleCase("helloWorld")).toBe("Hello World");
  });

  it("handles numbers after letters", () => {
    expect(toTitleCase("version2")).toBe("Version 2");
  });

  it("handles single word", () => {
    expect(toTitleCase("hello")).toBe("Hello");
  });

  it("handles empty string", () => {
    expect(toTitleCase("")).toBe("");
  });

  it("handles already title case (adds space before caps)", () => {
    // The regex adds a space before each uppercase letter
    expect(toTitleCase("Hello World")).toBe("Hello  World");
  });

  it("handles multiple underscores and hyphens", () => {
    expect(toTitleCase("foo_bar-baz")).toBe("Foo Bar Baz");
  });

  it("handles all uppercase (splits each letter)", () => {
    // Each uppercase letter gets a space before it
    expect(toTitleCase("HELLO")).toBe("H E L L O");
  });

  it("handles PascalCase", () => {
    expect(toTitleCase("HelloWorld")).toBe("Hello World");
  });
});

describe("normalizeChartKey", () => {
  it("removes spaces", () => {
    expect(normalizeChartKey("hello world")).toBe("helloworld");
  });

  it("converts to lowercase", () => {
    expect(normalizeChartKey("Hello World")).toBe("helloworld");
  });

  it("removes underscores", () => {
    expect(normalizeChartKey("hello_world")).toBe("helloworld");
  });

  it("removes hyphens", () => {
    expect(normalizeChartKey("hello-world")).toBe("helloworld");
  });

  it("handles empty string", () => {
    expect(normalizeChartKey("")).toBe("");
  });

  it("handles no arguments (default)", () => {
    expect(normalizeChartKey()).toBe("");
  });

  it("removes mixed separators", () => {
    expect(normalizeChartKey("hello_world-foo bar")).toBe("helloworldfoobar");
  });

  it("handles consecutive separators", () => {
    expect(normalizeChartKey("a__b--c  d")).toBe("abcd");
  });
});
