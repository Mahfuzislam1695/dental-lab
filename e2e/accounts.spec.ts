import { expect, test } from "@playwright/test";

import { getTotpCode } from "../src/lib/totp";
import { ACCOUNTS, DEMO_PASSWORD, dismissStorageNotice, signIn } from "./helpers";

test("a new lab signs up, has to accept the terms and confirms its email address", async ({
  page,
}) => {
  await page.goto("/signup");
  await dismissStorageNotice(page);
  await page.getByLabel("Lab name*").fill("Riverside Dental");
  await page.getByLabel("Email address*").fill("riverside@example.com");
  await page.getByLabel("Contact number*").fill("5551234567");
  await page.getByLabel("Client Lab").check();
  await page.getByLabel("Password*", { exact: true }).fill("riverside-pass");
  await page.getByLabel("Confirm password*").fill("riverside-pass");

  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Please accept the terms and the privacy policy")).toBeVisible();

  await page.getByLabel(/I accept the/).check();
  await page.getByRole("button", { name: "Create account" }).click();

  // A new lab gives its address before anything else.
  await expect(page.getByRole("heading", { name: "Manage Lab details" })).toBeVisible();
  await page.getByLabel("Country*").selectOption("USA");
  await page.getByLabel("State*").selectOption({ index: 1 });
  await page.getByLabel("City*").fill("Portland");
  await page.getByLabel("Zip code*").fill("97201");
  await page.getByRole("button", { name: "Update Lab" }).click();

  const banner = page.getByRole("complementary", { name: "Email confirmation" });
  await expect(banner).toContainText("riverside@example.com");

  await banner.getByRole("button", { name: "Send confirmation link" }).click();
  await banner.getByRole("link", { name: "Confirm my email address" }).click();
  await page.getByRole("button", { name: "Confirm my email address" }).click();
  await expect(page.getByText("Your email address is confirmed.")).toBeVisible();

  await page.getByRole("link", { name: "Continue to the app" }).click();
  await expect(page.getByRole("complementary", { name: "Email confirmation" })).toHaveCount(0);
});

test("an invited employee chooses a password with the invitation link", async ({ page }) => {
  await signIn(page, ACCOUNTS.clientAdmin);
  await dismissStorageNotice(page);
  await page.getByRole("link", { name: "Manage Employee" }).click();
  await page.getByRole("link", { name: "Add new user" }).click();
  await page.getByLabel("User name*").fill("Ava Collins");
  await page.getByLabel("Email*").fill("ava.collins@example.com");
  await page.getByLabel("Contact Number*").fill("5550001111");
  await page.getByRole("button", { name: "Add user" }).click();

  const dialog = page.getByRole("dialog", { name: "Invitation sent" });
  const link = await dialog.getByLabel("Invitation link").innerText();
  expect(link).toContain("/accept-invitation?token=");
  await dialog.getByRole("button", { name: "Done" }).click();

  const row = page.getByRole("row", { name: /Ava Collins/ });
  await expect(row.getByText("Invited")).toBeVisible();
  await expect(row.getByRole("button", { name: "Resend invitation" })).toBeVisible();

  await page.getByRole("button", { name: "Logout" }).click();
  await page.goto(link);
  await expect(page.getByText("Smile Dental Clinic invited you")).toBeVisible();
  await page.getByLabel("Password*", { exact: true }).fill("ava-password-1");
  await page.getByLabel("Confirm password*").fill("ava-password-1");
  await page.getByLabel(/I accept the/).check();
  await page.getByRole("button", { name: "Create my account" }).click();

  await expect(page.getByRole("heading", { name: "Orders", level: 1 })).toBeVisible();
  await expect(page.getByText("Hi Ava Collins!")).toBeVisible();
});

test("the profile lists the active session and saves notification preferences", async ({
  page,
}) => {
  await signIn(page, ACCOUNTS.serviceAdmin);
  await dismissStorageNotice(page);
  await page.goto("/me");

  await expect(page.getByText("This browser")).toBeVisible();
  await expect(page.getByRole("button", { name: "Set up two-step sign-in" })).toBeVisible();

  await page.getByLabel(/Messages/).uncheck();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByText("Notification preferences saved")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel(/Messages/)).not.toBeChecked();
});

test("the platform admin sees sign-ins in the audit log", async ({ page }) => {
  await signIn(page, ACCOUNTS.admin);
  await page.getByRole("link", { name: "Audit Log" }).click();

  await expect(page.getByRole("cell", { name: "auth.login" }).first()).toBeVisible();
  await expect(page.getByText("Signed in").first()).toBeVisible();
});

test("two-step sign-in asks for a code from the authenticator app", async ({ page }) => {
  await signIn(page, ACCOUNTS.employee);
  await dismissStorageNotice(page);
  await page.goto("/me");

  await page.getByRole("button", { name: "Set up two-step sign-in" }).click();
  const secret = (await page.getByLabel("Set-up key").innerText()).replaceAll(" ", "");
  await page.getByLabel(/Code from your authenticator app/).fill(await getTotpCode(secret));
  await page.getByRole("button", { name: "Switch on" }).click();
  await expect(page.getByText("Two-step sign-in is on.")).toBeVisible();

  await page.getByRole("button", { name: "Logout" }).click();
  await page.getByLabel("User email*").fill(ACCOUNTS.employee);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();

  const code = page.getByLabel("Authentication code*");
  await code.fill("000000");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page.getByText("The code is not correct.")).toBeVisible();

  await code.fill(await getTotpCode(secret));
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page.getByRole("heading", { name: "Orders", level: 1 })).toBeVisible();
});
