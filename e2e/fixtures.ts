import { test as base, expect } from "@playwright/test";

/** Block third-party requests (map tiles, fonts CDNs) so tests are deterministic offline. */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
    await provide(page);
  },
});

export { expect };

export const isPhone = (projectName: string) => projectName === "phone";
