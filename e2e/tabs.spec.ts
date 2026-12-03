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
    for (const group of await page.getByTestId("job-group").all()) {
      await expect(group).toContainText(/designer/i);
    }
  });

  test("company card links to its jobs", async ({ page }) => {
    await page.goto("/?company=iceye");
    await page.getByTestId("company-card").getByRole("link", { name: /open roles/ }).click();
    await expect(page).toHaveURL(/\/jobs\?company=iceye/);
    await expect(page.getByTestId("job-group")).toHaveCount(1);
  });
});
