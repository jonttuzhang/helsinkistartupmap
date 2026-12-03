/**
 * WCAG AA contrast for the colour tokens actually used for text, read from app/globals.css
 * for both themes. Normal text needs 4.5:1.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");

function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!.toLowerCase()]));
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

// [foreground, background] pairs used for text in the UI.
const PAIRS: [string, string][] = [
  ["text", "bg"],
  ["text", "surface"],
  ["text", "surface-2"],
  ["muted", "bg"],
  ["muted", "surface"],
  ["muted", "surface-2"],
  ["sea", "surface"],
  ["sea", "bg"],
  ["sea", "sea-soft"], // .tag-blue
  ["tram", "tram-soft"], // .tag-green
  ["tram", "surface"],
  ["surface", "text"], // .btn-primary and active chips
];

describe.each([
  ["light", tokens(":root")],
  ["dark", tokens('[data-theme="dark"]')],
])("%s theme", (_name, t) => {
  it.each(PAIRS)("%s on %s meets 4.5:1", (fg, bg) => {
    expect(t[fg], `missing --${fg}`).toBeDefined();
    expect(t[bg], `missing --${bg}`).toBeDefined();
    expect(contrast(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("contrast()", () => {
  it("matches known values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });
});

describe("hard-coded colours", () => {
  const light = tokens(":root");
  const dark = tokens('[data-theme="dark"]');
  it.each([
    ["error text (light)", "#b42318", light.surface!],
    ["error text (dark)", "#ff8a80", dark.surface!],
    ["error banner (light)", "#8a1c12", "#fdecea"],
    ["error banner (dark)", "#ffb4ab", "#3a1512"],
    ["demo badge (light)", "#8a4b0b", "#fff4e5"],
    ["demo badge (dark)", "#ffcc80", "#3a2a12"],
    ["cluster count (light)", light.surface!, light.sea!],
    ["cluster count (dark)", dark.surface!, dark.sea!],
  ])("%s", (_n, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("white monograms are readable on every tile colour", async () => {
    const { monogramColor } = await import("@/lib/text");
    const colours = new Set(Array.from({ length: 200 }, (_, i) => monogramColor(`company-${i}`)));
    for (const c of colours) expect(contrast("#ffffff", c.toLowerCase()), c).toBeGreaterThanOrEqual(4.5);
  });
});
