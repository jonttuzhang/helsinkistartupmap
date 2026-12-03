import { describe, expect, it } from "vitest";
import { iconCandidates } from "@/lib/logos";

describe("logo candidates", () => {
  it("prefers large and SVG icons, skips ICO, resolves relative URLs", () => {
    const html = `
      <link rel="icon" href="/favicon.ico" type="image/x-icon">
      <link rel="icon" type="image/png" sizes="32x32" href="/icons/32.png">
      <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple.png">
      <link rel='icon' href='https://cdn.example.com/logo.svg' type='image/svg+xml'>`;
    const c = iconCandidates(html, "https://www.example.fi/en/");
    expect(c[0]).toBe("https://cdn.example.com/logo.svg");
    expect(c[1]).toBe("https://www.example.fi/icons/apple.png");
    expect(c[2]).toBe("https://www.example.fi/icons/32.png");
    expect(c.some((u) => u.endsWith(".ico"))).toBe(false);
    expect(c.at(-1)).toBe("https://www.example.fi/favicon.png");
  });

  it("falls back to well-known paths when the page has no icons", () => {
    expect(iconCandidates("", "https://example.fi")).toEqual([
      "https://example.fi/apple-touch-icon.png",
      "https://example.fi/apple-touch-icon-precomposed.png",
      "https://example.fi/favicon.png",
    ]);
  });
});
