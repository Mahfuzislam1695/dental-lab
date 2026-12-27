import { expect, test } from "@playwright/test";

import { ACCOUNTS, dismissStorageNotice, signIn } from "./helpers";

test("a lab on the free plan is offered an upgrade instead of analytics", async ({ page }) => {
  await signIn(page, ACCOUNTS.starterClientAdmin);
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Analytics" })
    .click();

  await expect(page.getByText("Analytics is not part of your plan")).toBeVisible();
  await page.getByRole("link", { name: "See plans" }).click();
  await expect(page.getByRole("heading", { name: "Billing", level: 1 })).toBeVisible();
});

test("a lab on the Pro plan sees analytics, its card on file and its invoice", async ({ page }) => {
  await signIn(page, ACCOUNTS.clientAdmin);
  await dismissStorageNotice(page);
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Analytics" })
    .click();
  await expect(page.getByText("Analytics is not part of your plan")).toHaveCount(0);
  await expect(page.getByText("Spend").first()).toBeVisible();

  await page.getByRole("link", { name: "Billing" }).click();
  await expect(page.getByText(/Visa.*4242/)).toBeVisible();
  await expect(page.getByText("Next charge")).toBeVisible();

  await page
    .getByRole("link", { name: /Open invoice #/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Invoice", level: 1 })).toBeVisible();
  await expect(page.getByText("Total paid")).toBeVisible();
});

test("a free lab buys the Pro plan and the card is kept on file", async ({ page }) => {
  await signIn(page, ACCOUNTS.starterClientAdmin);
  await dismissStorageNotice(page);
  await page.getByRole("link", { name: "Billing" }).click();
  await expect(page.getByText("No card on file.")).toBeVisible();

  await page.getByRole("button", { name: "Switch to Pro" }).click();
  const dialog = page.getByRole("dialog", { name: "Switch to the Pro plan" });
  await dialog.getByLabel("Card number").fill("4242 4242 4242 4242");
  await dialog.getByLabel("Expiration date, MM / YY").fill("12/34");
  await dialog.getByLabel("Security code").fill("123");
  await dialog.getByRole("button", { name: /^Pay / }).click();

  await expect(page.getByText("Your lab is now on the Pro plan")).toBeVisible();
  await expect(page.getByText(/Visa.*4242/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Open invoice #/ })).toHaveCount(1);
});

test("the platform admin changes a price, and the landing page follows", async ({ page }) => {
  await signIn(page, ACCOUNTS.admin);
  await dismissStorageNotice(page);
  await page.getByRole("link", { name: "Plans" }).click();

  const pro = page.getByRole("form", { name: "Pro plan" });
  await pro.getByLabel(/Price per month/).fill("59");
  await pro.getByRole("button", { name: "Save Pro" }).click();
  await expect(page.getByText("Pro plan saved")).toBeVisible();

  await page.getByRole("link", { name: "Subscriptions" }).click();
  await expect(page.getByText("Monthly recurring revenue")).toBeVisible();
  await expect(page.getByText("$118.00")).toBeVisible();

  await page.goto("/home");
  await expect(page.locator("#pricing").getByText("$59.00")).toBeVisible();
});
