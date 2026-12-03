import { test, expect } from "./fixtures";

test.describe("map + companies", () => {
  test("map loads with markers and clusters", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("map")).toHaveAttribute("data-ready", "true");
    await expect(page.locator(".hsm-marker, .hsm-cluster").first()).toBeVisible();
    await expect(page.getByText("OpenStreetMap", { exact: false }).first()).toBeAttached();
  });

  test("a filter chip narrows the list and updates the URL", async ({ page }) => {
    await page.goto("/?list=1");
    await expect(page.getByRole("heading", { name: "54 companies" })).toBeVisible();
    await page.getByRole("button", { name: /^Hiring/ }).click();
    await expect(page.getByRole("heading", { name: "10 companies" })).toBeVisible();
    await expect(page).toHaveURL(/hiring=1/);
  });

  test("sector dropdown filters", async ({ page }) => {
    await page.goto("/?list=1");
    await page.getByRole("button", { name: "Sector" }).click();
    await page.getByRole("menuitemradio", { name: /Gaming/ }).click();
    await expect(page).toHaveURL(/sector=Gaming/);
    await expect(page.getByTestId("company-row")).toHaveCount(5);
  });

  test("search filters companies", async ({ page }) => {
    await page.goto("/?list=1");
    await page.getByRole("searchbox", { name: "Search the map" }).fill("keilaranta");
    await expect(page.getByTestId("company-row")).toHaveCount(3);
  });

  test("clicking a company in the list opens its card", async ({ page }) => {
    await page.goto("/?list=1");
    await page.getByTestId("company-row").filter({ hasText: "Supercell" }).click();
    const card = page.getByTestId("company-card");
    await expect(card).toBeVisible();
    await expect(card.getByRole("heading", { name: "Supercell" })).toBeVisible();
    await expect(card.getByRole("link", { name: /Visit site/ })).toHaveAttribute("href", "https://supercell.com");
    await expect(card.getByRole("link", { name: /21 open roles/ })).toBeVisible();
    await expect(page).toHaveURL(/company=supercell/);
  });

  test("clicking a map marker opens its card", async ({ page }) => {
    await page.goto("/?company=supercell");
    await expect(page.getByTestId("map")).toHaveAttribute("data-ready", "true");
    // The deep link flies to Supercell; at zoom 15 it is no longer clustered.
    const marker = page.locator('.hsm-marker[data-company-id="supercell"]');
    await expect(marker).toBeVisible();
    await expect(marker).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Close company card" }).click();
    await expect(page.getByTestId("company-card")).toBeHidden();
    await marker.click();
    await expect(page.getByTestId("company-card").getByRole("heading", { name: "Supercell" })).toBeVisible();
  });

  test("shareable URL opens filters and a company directly", async ({ page }) => {
    await page.goto("/?sector=AI&hiring=1&list=1");
    await expect(page.getByTestId("company-row")).toHaveCount(1);
    await expect(page.getByTestId("company-row")).toContainText("Upright Project");
  });
});
