import { test, expect, isPhone } from "./fixtures";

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

  test("choosing a company in the list flies the map to it", async ({ page }, info) => {
    await page.goto("/?list=1");
    await expect(page.getByTestId("map")).toHaveAttribute("data-ready", "true");
    await page.getByTestId("company-row").filter({ hasText: "Wolt" }).click();
    await expect.poll(async () => Number(await page.getByTestId("map").getAttribute("data-zoom"))).toBeGreaterThanOrEqual(14.9);
    // Then another one: must fly to the new company, not the previous one.
    // (On phones picking a company closes the list, so open it again.)
    if (isPhone(info.project.name)) await page.getByRole("button", { name: "List view" }).click();
    await page.getByTestId("company-row").filter({ hasText: "ICEYE" }).click();
    await expect(page.getByTestId("company-card").getByRole("heading", { name: "ICEYE" })).toBeVisible();
    await expect(page.locator('.hsm-marker[data-company-id="iceye"]')).toBeInViewport();
  });

  test("a filtered-out company stays on the map while its card is open", async ({ page }) => {
    await page.goto("/?company=supercell&sector=AI");
    await expect(page.getByTestId("company-card")).toBeVisible();
    await expect(page.locator('.hsm-marker[data-company-id="supercell"]')).toBeVisible();
  });

  test("shareable URL opens filters and a company directly", async ({ page }) => {
    await page.goto("/?sector=AI&hiring=1&list=1");
    await expect(page.getByTestId("company-row")).toHaveCount(1);
    await expect(page.getByTestId("company-row")).toContainText("Upright Project");
  });
});

test("desktop: bottom card row lists companies nearest first and opens a card", async ({ page }, info) => {
  test.skip(isPhone(info.project.name), "desktop layout");
  await page.goto("/");
  const row = page.getByTestId("bottom-cards");
  await expect(row.locator("li")).toHaveCount(54);
  await expect(page.getByText("54 companies · nearest first")).toBeVisible();
  await expect(page.getByText(/^1–\d+ of 54$/)).toBeVisible();
  const firstName = (await row.locator("li h3").first().innerText()).trim();
  await row.locator("li").first().getByRole("button", { name: firstName }).click();
  await expect(page.getByTestId("company-card").getByRole("heading", { name: firstName })).toBeVisible();
  await page.getByRole("button", { name: "Next companies" }).click();
  await expect(page.getByText(/^[2-9]\d*–\d+ of 54$/)).toBeVisible();
});
