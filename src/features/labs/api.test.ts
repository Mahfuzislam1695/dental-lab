import { describe, expect, it } from "vitest";

import { getProfile } from "@/features/auth/api";
import { listOrders } from "@/features/orders/api";
import { startSession } from "@/lib/session";
import { ACCOUNTS, expectApiError, signInAs } from "@/test/helpers";

import { getLab, listLabs, updateLab, updateOwnLab } from "./api";
import type { OwnLabInput } from "./schemas";

const OWN_LAB_INPUT: OwnLabInput = {
  firstName: "Renamed Lab",
  emailAddress: "renamed.lab@example.com",
  contactNumber: "5550002222",
  country: "Canada",
  stateName: "Ontario",
  city: "Toronto",
  zipCode: "M5V 2T6",
};

/** Deactivates a lab as the platform admin, who stays signed in. */
async function deactivateLab(labId: string): Promise<void> {
  await signInAs(ACCOUNTS.admin);
  const lab = await getLab(labId);
  if (lab.userRole !== "clientAdmin" && lab.userRole !== "serviceAdmin") {
    throw new Error("The account under test is not a lab");
  }
  await updateLab(labId, {
    firstName: lab.firstName,
    emailAddress: lab.emailAddress,
    contactNumber: lab.contactNumber,
    userRole: lab.userRole,
    labCapacity: lab.labCapacity === undefined ? "" : String(lab.labCapacity),
    status: "INACTIVE",
    country: lab.country ?? "",
    stateName: lab.stateName ?? "",
    city: lab.city ?? "",
    zipCode: lab.zipCode ?? "",
  });
}

describe("listLabs", () => {
  it("gives platform staff every lab with its free capacity", async () => {
    await signInAs(ACCOUNTS.admin);

    const labs = await listLabs();

    expect(labs.length).toBeGreaterThan(0);
    expect(labs.every((lab) => lab.lab)).toBe(true);
    expect(labs.some((lab) => lab.userRole === "serviceAdmin")).toBe(true);
  });

  it("keeps the contact details of other labs from client labs", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(listLabs(), "UNAUTHORIZED");
  });

  it("keeps the contact details of other labs from service labs", async () => {
    await signInAs(ACCOUNTS.serviceAdmin);

    await expectApiError(listLabs(), "UNAUTHORIZED");
  });
});

describe("updateOwnLab", () => {
  it("lets a lab admin edit the details of the lab", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    const lab = await updateOwnLab(OWN_LAB_INPUT);

    expect(lab).toMatchObject({ firstName: "Renamed Lab", city: "Toronto" });
  });

  it.each([ACCOUNTS.clientEmployee, ACCOUNTS.serviceEmployee, ACCOUNTS.employee])(
    "is closed to %s, who has no lab record",
    async (email) => {
      const before = await signInAs(email);

      await expectApiError(updateOwnLab(OWN_LAB_INPUT), "UNAUTHORIZED");
      expect((await getProfile()).firstName).toBe(before.firstName);
    }
  );
});

describe("a deactivated lab", () => {
  it("can no longer sign in, and neither can its employees", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    await deactivateLab(lab._id);

    await expectApiError(signInAs(ACCOUNTS.clientAdmin), "INACTIVE_USER");
    await expectApiError(signInAs(ACCOUNTS.clientEmployee), "INACTIVE_USER");
  });

  it("loses the sessions that were open when it was deactivated", async () => {
    const employee = await signInAs(ACCOUNTS.clientEmployee);
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    await deactivateLab(lab._id);

    startSession(employee._id, "session-from-before");
    await expectApiError(listOrders(), "UNAUTHORIZED");

    startSession(lab._id, "session-from-before");
    await expectApiError(listOrders(), "UNAUTHORIZED");
  });

  it("does not affect another lab", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    await deactivateLab(lab._id);

    await signInAs(ACCOUNTS.otherClientAdmin);

    await expect(listOrders()).resolves.toBeInstanceOf(Array);
  });
});
