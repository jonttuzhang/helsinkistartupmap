import { test, expect } from "./fixtures";

test.describe("tabs", () => {
  test("jobs tab lists roles grouped by company and filters", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Jobs", exact: true }).click();
    await expect(page).toHaveURL(/\/jobs$/);
    await expect(page.getByRole("heading", { name: "Startup jobs" })).toBeVisible();
    await expect(page.getByTestId("job-group")).toHaveCount(10);
    await page.getByRole("button", { name: /^Wolt/ }).click();
    await expect(page.getByTestId("job-group")).toHaveCount(1);
    await expect(page.getByTestId("job-group").getByRole("link").nth(1)).toHaveAttribute("href", /greenhouse\.io\/wolt/);
  });

  test("jobs search uses the top bar", async ({ page }) => {
    await page.goto("/jobs");
    await page.getByRole("searchbox", { name: "Search jobs" }).fill("designer");
    await expect(page).toHaveURL(/q=designer/);
    await expect(page.getByTestId("job-group").filter({ hasNotText: /designer/i })).toHaveCount(0);
    await expect(page.getByTestId("job-group").first()).toBeVisible();
  });

  test("company card links to its jobs", async ({ page }) => {
    await page.goto("/?company=iceye");
    await page.getByTestId("company-card").getByRole("link", { name: /open roles/ }).click();
    await expect(page).toHaveURL(/\/jobs\?company=iceye/);
    await expect(page.getByTestId("job-group")).toHaveCount(1);
  });
});

test.describe("events", () => {
  test("events tab groups by date and filters by type and free", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Events", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Startup events" })).toBeVisible();
    const all = await page.getByTestId("event").count();
    expect(all).toBeGreaterThan(0);
    await page.getByRole("group", { name: "Filter events" }).getByRole("button", { name: /^Workshop/ }).click();
    await expect(page).toHaveURL(/type=Workshop/);
    await expect(page.getByTestId("event").filter({ hasNotText: "Workshop" })).toHaveCount(0);
    const workshops = await page.getByTestId("event").count();
    expect(workshops).toBeGreaterThan(0);
    expect(workshops).toBeLessThan(all);
    await page.getByRole("group", { name: "Filter events" }).getByRole("button", { name: /^Free/ }).click();
    await expect(page).toHaveURL(/free=1/);
    await expect(page.getByTestId("event").filter({ hasNotText: "Free" })).toHaveCount(0);
  });

  test("add to calendar downloads an .ics file", async ({ page }) => {
    await page.goto("/events");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("event").first().getByRole("link", { name: "Add to calendar" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.ics$/);
  });
});

test.describe("static pages", () => {
  test("about credits the data sources and the inspiration", async ({ page }) => {
    await page.goto("/about");
    for (const text of ["PRH", "OpenStreetMap", "OpenFreeMap", "foundercal", "London Startup Map"]) {
      await expect(page.getByRole("main")).toContainText(text);
    }
  });

  test("privacy explains deletion requests", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { name: "Your rights" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText("delete");
  });

  test("sitemap and robots are served", async ({ request }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain("/company/supercell");
    expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  });

  test("unknown pages show a friendly 404", async ({ page }) => {
    const res = await page.goto("/nope");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /isn.t on the map/ })).toBeVisible();
  });
});

test("company profile page", async ({ page }) => {
  await page.goto("/?company=supercell");
  await page.getByTestId("company-card").getByRole("link", { name: "Profile" }).click();
  await expect(page).toHaveURL(/\/company\/supercell$/);
  await expect(page.getByRole("heading", { level: 1, name: "Supercell" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Open roles/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nearby" })).toBeVisible();
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
});

test("jobs can be filtered by role", async ({ page }) => {
  await page.goto("/jobs");
  await page.getByRole("group", { name: "Filter by role" }).getByRole("button", { name: /^Design/ }).click();
  await expect(page).toHaveURL(/role=Design/);
  await expect(page.getByTestId("job-group").first()).toBeVisible();
  await expect(page.getByTestId("job-group").filter({ hasText: /Engineer\b/ }).filter({ hasNotText: /Design|Artist/ })).toHaveCount(0);
});
