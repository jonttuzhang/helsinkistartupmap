import { test, expect, isPhone } from "./fixtures";

test.describe("list your company", () => {
  test("shows errors, then a clear demo-mode message", async ({ page }, info) => {
    await page.goto("/");
    // Phones: the button lives in the menu.
    if (isPhone(info.project.name)) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "List your company" }).click();
    await expect(page.getByRole("heading", { name: "List your company" })).toBeVisible();

    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.locator("#form-message")).toContainText("Please fix");
    await expect(page.getByText("Please tick the box to continue")).toBeVisible();

    await page.getByLabel("Company name").fill("Example Oy");
    await page.getByLabel("Website").fill("example.fi");
    await page.getByLabel("Street address").fill("Lapinlahdenkatu 16, Helsinki");
    await page.getByLabel("Sector").selectOption("AI");
    await page.getByLabel("Stage").selectOption("Early stage");
    await page.getByLabel("Short description").fill("A test listing for the smoke test.");
    await page.getByLabel("Contact email").fill("test@example.org");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.getByTestId("demo-notice")).toContainText("Demo mode: not saved");
  });
});

test("admin explains it needs Supabase in demo mode", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByTestId("admin-demo")).toContainText("Admin needs Supabase");
});

test("newsletter validates and shows demo mode", async ({ page }) => {
  await page.goto("/newsletter");
  await page.getByRole("textbox", { name: "Email" }).fill("not-an-email");
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await page.getByRole("textbox", { name: "Email" }).fill("reader@example.org");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByTestId("demo-notice")).toContainText("Demo mode: not saved");
});
