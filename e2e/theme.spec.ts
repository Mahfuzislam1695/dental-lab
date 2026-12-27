import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { ACCOUNTS, dismissStorageNotice, signIn } from "./helpers";

/** How many texts on the page fail the WCAG AA contrast check. */
async function countLowContrast(page: Page): Promise<number> {
  const result = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  return result.violations.reduce((sum, violation) => sum + violation.nodes.length, 0);
}

const html = (page: Page) => page.locator("html");

test.describe("on a device set to dark", () => {
  test.use({ colorScheme: "dark" });

  test("pages open dark, and a choice of light is remembered", async ({ page }) => {
    await page.goto("/login");
    await expect(html(page)).toHaveAttribute("data-theme", "dark");

    await page.getByRole("button", { name: "Theme: System" }).click();
    await page.getByRole("menuitemradio", { name: "Light" }).click();
    await expect(html(page)).toHaveAttribute("data-theme", "light");

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-theme", "light");
    await expect(page.getByRole("button", { name: "Theme: Light" })).toBeVisible();

    await page.getByRole("button", { name: "Theme: Light" }).click();
    await page.getByRole("menuitemradio", { name: "System" }).click();
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
  });

  test("the theme is set before the page is drawn", async ({ browser }) => {
    // Without JavaScript nothing but the script in <head> could set it; with
    // JavaScript off that script does not run either, so the page stays light.
    const context = await browser.newContext({ colorScheme: "dark", javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/terms");
    await expect(html(page)).toHaveAttribute("data-theme", "light");
    await context.close();

    // With JavaScript, the attribute is there as soon as the document has been parsed.
    const scripted = await browser.newContext({ colorScheme: "dark" });
    const scriptedPage = await scripted.newPage();
    await scriptedPage.goto("/terms", { waitUntil: "commit" });
    await expect(html(scriptedPage)).toHaveAttribute("data-theme", "dark");
    await scripted.close();
  });

  test("what is printed stays light", async ({ page }) => {
    await page.goto("/terms");
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

    expect(await background()).not.toBe("rgb(255, 255, 255)");
    await page.emulateMedia({ media: "print" });
    expect(await background()).toBe("rgb(255, 255, 255)");
  });
});

test("the choice made in the app holds on every page", async ({ page }) => {
  await signIn(page, ACCOUNTS.clientAdmin);
  await dismissStorageNotice(page);
  await expect(html(page)).toHaveAttribute("data-theme", "light");

  await page.getByRole("button", { name: "Theme: System" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(html(page)).toHaveAttribute("data-theme", "dark");

  await page.getByRole("link", { name: "Billing" }).click();
  await expect(page.getByRole("heading", { name: "Billing", level: 1 })).toBeVisible();
  await expect(html(page)).toHaveAttribute("data-theme", "dark");

  await page.goto("/home");
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
});

// The light theme has known low-contrast texts (grey labels, white on status colours).
// The dark theme must not add to them.
for (const path of ["/home", "/login", "/", "/billing", "/orders/add", "/analytics"]) {
  test(`dark is at least as readable as light on ${path}`, async ({ page }) => {
    await signIn(page, ACCOUNTS.clientAdmin);
    await dismissStorageNotice(page);

    await page.goto(path);
    await page.waitForLoadState("networkidle");
    // Colours fade from one theme to the other; measure the end state, not the fade.
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
    const light = await countLowContrast(page);

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    const dark = await countLowContrast(page);

    expect(dark).toBeLessThanOrEqual(light);
  });
}
