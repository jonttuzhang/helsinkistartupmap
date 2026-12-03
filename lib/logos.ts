/**
 * Pick the best icon URL(s) from a homepage's HTML: apple-touch-icon and large <link rel=icon>
 * first (they are square and big), then og:image-free fallbacks at well-known paths.
 */
export function iconCandidates(html: string, pageUrl: string): string[] {
  const out: { href: string; score: number }[] = [];
  const linkRe = /<link\b[^>]*>/gi;
  for (const tag of html.match(linkRe) ?? []) {
    const rel = attr(tag, "rel")?.toLowerCase() ?? "";
    const href = attr(tag, "href");
    if (!href || !/(^|\s)(icon|apple-touch-icon|apple-touch-icon-precomposed|shortcut icon)(\s|$)/.test(rel)) continue;
    const sizes = attr(tag, "sizes") ?? "";
    const size = Math.max(0, ...sizes.split(/\s+/).map((s) => Number(s.split("x")[0]) || 0));
    const type = attr(tag, "type") ?? "";
    let score = size || (rel.includes("apple") ? 180 : 16);
    if (/\.ico(\?|$)/i.test(href) || type.includes("icon")) score -= 1000; // ICO can't be converted
    if (/\.svg(\?|$)/i.test(href) || type.includes("svg")) score += 200; // scales cleanly
    out.push({ href: resolve(href, pageUrl), score });
  }
  const ranked = out
    .filter((c) => c.score > -900)
    .sort((a, b) => b.score - a.score)
    .map((c) => c.href);
  const fallbacks = ["/apple-touch-icon.png", "/apple-touch-icon-precomposed.png", "/favicon.png"].map((p) => resolve(p, pageUrl));
  return Array.from(new Set([...ranked, ...fallbacks]));
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? (m[2] ?? m[3] ?? m[4] ?? null) : null;
}

function resolve(href: string, base: string): string {
  try {
    return new URL(href.replace(/&amp;/g, "&"), base).toString();
  } catch {
    return href;
  }
}
