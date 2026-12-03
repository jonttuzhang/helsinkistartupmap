/**
 * Download each company's logo once into public/logos/{id}.png (128×128, white background)
 * and record which ids have one in data/logos.json. Companies without a logo get a
 * coloured monogram tile in the UI.
 *
 *   pnpm fetch:logos            only companies without a logo yet
 *   pnpm fetch:logos --force    refetch everything
 *
 * Run it on a machine with internet access and commit the results.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import companies from "../seed/companies.json";
import { iconCandidates } from "../lib/logos";
import { normalizeWebsite } from "../lib/text";

const ROOT = join(import.meta.dirname, "..");
const OUT = join(ROOT, "public/logos");
const force = process.argv.includes("--force");
const UA = "Mozilla/5.0 (compatible; helsinkistartupmap-logo-fetcher/1.0)";

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

async function toPng(bytes: Buffer): Promise<Buffer | null> {
  try {
    const img = sharp(bytes, { density: 300 });
    const meta = await img.metadata();
    if (!meta.width || meta.width < 32) return null; // too small to look good
    // Keep the logo's own background if it has one; otherwise pad onto white.
    return await img
      .resize(128, 128, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .flatten({ background: "#ffffff" })
      .png()
      .toBuffer();
  } catch {
    return null;
  }
}

async function fetchLogo(website: string): Promise<Buffer | null> {
  let html = "";
  let pageUrl = website;
  try {
    const res = await get(website);
    pageUrl = res.url;
    html = await res.text();
  } catch {
    /* still try the well-known paths */
  }
  // The site's own icons first; icon.horse (a public favicon service) as a fallback.
  const host = new URL(website).hostname.replace(/^www\./, "");
  for (const url of [...iconCandidates(html, pageUrl), `https://icon.horse/icon/${host}`]) {
    try {
      const res = await get(url);
      // icon.horse answers every domain; its generated letter tiles are not real logos.
      if (res.headers.get("x-icon-fallback") === "true") continue;
      const png = await toPng(Buffer.from(await res.arrayBuffer()));
      if (png) return png;
    } catch {
      /* next candidate */
    }
  }
  return null;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const manifestPath = join(ROOT, "data/logos.json");
  const have = new Set<string>(force ? [] : (JSON.parse(readFileSync(manifestPath, "utf8")) as string[]));
  const missing: string[] = [];
  // Logos checked by eye and found wrong or unusable; these companies keep a monogram.
  const rejects = new Set<string>(JSON.parse(readFileSync(join(ROOT, "data/logo-rejects.json"), "utf8")) as string[]);
  for (const c of companies) {
    const site = normalizeWebsite(c.web);
    if (rejects.has(c.id)) {
      rmSync(join(OUT, `${c.id}.png`), { force: true });
      have.delete(c.id);
      continue;
    }
    const file = join(OUT, `${c.id}.png`);
    if (!site) continue;
    if (!force && existsSync(file)) {
      have.add(c.id);
      continue;
    }
    const png = await fetchLogo(site);
    if (png) {
      writeFileSync(file, png);
      have.add(c.id);
      console.log(`✓ ${c.id}`);
    } else {
      missing.push(c.id);
      console.log(`· ${c.id} (no usable logo, monogram will be used)`);
    }
  }
  writeFileSync(manifestPath, JSON.stringify([...have].sort(), null, 2) + "\n");
  console.log(`\n${have.size} logos, ${missing.length} without.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
