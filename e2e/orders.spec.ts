import { expect, test, type Page } from "@playwright/test";

import { ACCOUNTS, dismissStorageNotice, signIn } from "./helpers";

/** Opens the first order of the dashboard that has this status. */
async function openOrderWithStatus(page: Page, status: string) {
  await page.getByRole("button", { name: "List view" }).click();
  await page
    .getByRole("row", { name: new RegExp(status) })
    .first()
    .getByRole("link")
    .first()
    .click();
  await expect(page.getByRole("heading", { name: /Order #\d+ details/ })).toBeVisible();
}

test("a client lab changes its request and then cancels the order", async ({ page }) => {
  await signIn(page, ACCOUNTS.clientAdmin);
  await dismissStorageNotice(page);
  await openOrderWithStatus(page, "ASSIGNED");

  await page.getByRole("button", { name: "Change request" }).click();
  const request = page.getByRole("dialog", { name: /Change the request/ });
  await request.getByLabel("Comments for the lab").fill("Please match the neighbouring teeth.");
  await request.getByLabel("Shipping method*").selectOption("pickup");
  await request.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Request updated")).toBeVisible();
  await expect(page.getByText("Please match the neighbouring teeth.")).toBeVisible();

  await page.getByRole("button", { name: "Cancel Order" }).click();
  const cancel = page.getByRole("dialog", { name: /Cancel order/ });
  await cancel.getByLabel("Reason*").fill("Ordered twice by mistake");
  await cancel.getByRole("button", { name: "Cancel order" }).click();

  await expect(page.getByText("Order cancelled and payment refunded")).toBeVisible();
  await expect(page.getByText("This order was cancelled")).toBeVisible();
  await expect(page.getByRole("button", { name: "Change request" })).toHaveCount(0);
});

test("platform staff reassign an open order to another service lab", async ({ page }) => {
  await signIn(page, ACCOUNTS.admin);
  await dismissStorageNotice(page);
  await openOrderWithStatus(page, "IN PROCESS");

  await page.getByRole("button", { name: "Reassign" }).click();
  const dialog = page.getByRole("dialog", { name: /Reassign order/ });
  const lab = dialog.getByLabel("New service lab*");
  await expect(lab.locator("option")).not.toHaveCount(1);
  await lab.selectOption({ index: 1 });
  await dialog.getByRole("button", { name: "Reassign" }).click();

  await expect(page.getByText("Order reassigned")).toBeVisible();
  await expect(page.getByText("Order moved to another service lab")).toBeVisible();
});

test("a client lab accepts a delivery and requests a free remake", async ({ page }) => {
  await signIn(page, ACCOUNTS.clientAdmin);
  await dismissStorageNotice(page);
  await openOrderWithStatus(page, "DELIVERED");
  const original = page.url();

  await page.getByRole("combobox").first().selectOption("COMPLETED");
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.getByText("Status changed", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Request remake" }).click();
  const dialog = page.getByRole("dialog", { name: /Request a remake/ });
  await dialog.getByLabel(/What is wrong/).fill("The crown does not fit the preparation.");
  await dialog.getByRole("button", { name: "Request remake" }).click();

  await expect(page.getByText("This is a free remake of")).toBeVisible();
  await expect(page).not.toHaveURL(original);

  await page.goto(original);
  await expect(page.getByText("A free remake of this order was requested")).toBeVisible();
  await expect(page.getByRole("button", { name: "Request remake" })).toHaveCount(0);
});

test("a service lab sees the payout status of its completed orders", async ({ page }) => {
  await signIn(page, ACCOUNTS.serviceAdmin);
  await page.getByRole("link", { name: "Payout Status" }).click();

  await expect(page.getByText("Awaiting payout").first()).toBeVisible();
  await expect(page.getByRole("columnheader", { name: /Paid on/ })).toBeVisible();
  // Service labs never see amounts.
  await expect(page.getByText("$")).toHaveCount(0);
});
