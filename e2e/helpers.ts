import { expect, type Page } from "@playwright/test";

/** Password of every seeded demo account. */
export const DEMO_PASSWORD = "123456";

/** Seeded accounts by role; see the "Demo accounts" panel on the sign-in page. */
export const ACCOUNTS = {
  admin: "admin@dentallab.com",
  employee: "employee@dentallab.com",
  /** Client lab on the Pro plan. */
  clientAdmin: "client@dentallab.com",
  /** Client lab on the free Starter plan. */
  starterClientAdmin: "bright@dentallab.com",
  serviceAdmin: "service@dentallab.com",
} as const;

/** Signs in through the form and waits for the dashboard. */
export async function signIn(page: Page, emailAddress: string, password = DEMO_PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("User email*").fill(emailAddress);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByRole("heading", { name: "Orders", level: 1 })).toBeVisible();
}

/** Closes the one-time notice about browser storage, which covers the bottom of the page. */
export async function dismissStorageNotice(page: Page) {
  await page
    .getByRole("complementary", { name: "Cookies and browser storage" })
    .getByRole("button", { name: "OK" })
    .click();
}
