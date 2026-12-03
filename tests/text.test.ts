import { describe, expect, it } from "vitest";
import { displayHost, fold, monogram, normalizeWebsite, slugify, streetKey } from "@/lib/text";

describe("text helpers", () => {
  it("folds Finnish letters", () => expect(fold("Jätkäsaari Öljy Å")).toBe("jatkasaari oljy a"));
  it("slugifies", () => expect(slugify("Epicenter AI Campfire: vibe coding!")).toBe("epicenter-ai-campfire-vibe-coding"));
  it("normalises websites", () => {
    expect(normalizeWebsite("wolt.com")).toBe("https://wolt.com");
    expect(normalizeWebsite("http://x.fi")).toBe("http://x.fi");
    expect(normalizeWebsite("")).toBeNull();
  });
  it("displays hosts", () => expect(displayHost("https://www.wolt.com/en")).toBe("wolt.com"));
  it("street keys ignore notes and city", () => {
    expect(streetKey("Lapinlahdenkatu 16 (Maria 01)")).toBe(streetKey("Lapinlahdenkatu 16"));
    expect(streetKey("Otakaari 5, Espoo")).toBe("otakaari 5");
  });
  it("monograms", () => {
    expect(monogram("RELEX Solutions")).toBe("RS");
    expect(monogram("Wolt")).toBe("WO");
  });
});
