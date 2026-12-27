import { expect, test } from "@playwright/test";

import { ACCOUNTS, dismissStorageNotice, signIn } from "./helpers";

test("the landing page shows the plans and links to the legal pages", async ({ page }) => {
  await page.goto("/home");

  const pricing = page.locator("#pricing");
  await expect(pricing.getByRole("heading", { name: "Starter" })).toBeVisible();
  await expect(pricing.getByRole("heading", { name: "Pro" })).toBeVisible();
  await expect(pricing.getByText("$49.00")).toBeVisible();

  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Terms of Service" })).toHaveAttribute(
    "href",
    "/terms"
  );
  await expect(footer.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
    "href",
    "/privacy"
  );
});

test("the storage notice is shown once", async ({ page }) => {
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Terms of Service", level: 1 })).toBeVisible();

  await dismissStorageNotice(page);
  await page.goto("/privacy");

  await expect(page.getByRole("heading", { name: "Privacy Policy", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "Cookies and browser storage" })
  ).toHaveCount(0);
});

test("a contact message reaches the support inbox", async ({ page }) => {
  await page.goto("/contact");
  await dismissStorageNotice(page);

  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Subject is required")).toBeVisible();

  await page.getByLabel("Your name*").fill("Jordan Reyes");
  await page.getByLabel("Email address*").fill("jordan@example.com");
  await page.getByLabel("Subject*").fill("Question about plans");
  await page.getByLabel("Message*").fill("Can a lab have more than ten employees on Pro?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thank you, your message was sent.")).toBeVisible();

  await signIn(page, ACCOUNTS.admin);
  await page.getByRole("link", { name: "Support Inbox" }).click();
  await expect(page.getByRole("heading", { name: "Question about plans" })).toBeVisible();
  await expect(page.getByText("Can a lab have more than ten employees on Pro?")).toBeVisible();
});

test("a newsletter address can be unsubscribed", async ({ page }) => {
  await page.goto("/unsubscribe?email=reader@example.com");

  await expect(page.getByLabel("Email address*")).toHaveValue("reader@example.com");
  await page.getByRole("button", { name: "Unsubscribe" }).click();

  await expect(page.getByText("no longer receives the newsletter")).toBeVisible();
});
