import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

const PAGES = ["/", "/?list=1", "/?company=maria01", "/jobs", "/events", "/company/supercell", "/submit", "/newsletter", "/about", "/privacy", "/admin"];

for (const theme of ["light", "dark"] as const) {
  test.describe(`accessibility (${theme})`, () => {
    test.use({ colorScheme: theme });
    for (const path of PAGES) {
      test(`${path} has no serious axe violations`, async ({ page }) => {
        await page.goto(path);
        if (path.startsWith("/?") || path === "/") await expect(page.getByTestId("map")).toHaveAttribute("data-ready", "true");
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          // MapLibre's canvas and its own controls are third-party; our markers are checked.
          .exclude(".maplibregl-canvas")
          .analyze();
        const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
      });
    }
  });
}
