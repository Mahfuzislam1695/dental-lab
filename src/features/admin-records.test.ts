import { describe, expect, it } from "vitest";

import { listAuditLogs } from "@/features/audit/api";
import { getProfile, login, signup } from "@/features/auth/api";
import {
  deleteContactMessage,
  listContactMessages,
  sendContactMessage,
} from "@/features/contact/api";
import { createDentist, deleteDentist, listDentists } from "@/features/dentists/api";
import { createLab, deleteLab, listLabs } from "@/features/labs/api";
import { listNotifications } from "@/features/notifications/api";
import { sendMessage } from "@/features/order-details/api";
import { cancelOrder } from "@/features/orders/api";
import { createPatient, deletePatient, listPatients } from "@/features/patients/api";
import { createProduct, deleteProduct, listProducts } from "@/features/pricing/api";
import {
  createEmployee,
  deleteEmployee,
  listEmployees,
  updateNotificationPreferences,
} from "@/features/users/api";
import {
  describeFileError,
  FileRejectedError,
  isFileAvailable,
  loadFile,
  storeFile,
} from "@/lib/files";
import type { OrderFile } from "@/types/order";
import {
  acceptInvitationOf,
  ACCOUNTS,
  expectApiError,
  findSeedOrder,
  signInAs,
} from "@/test/helpers";

const EMPLOYEE = {
  firstName: "Ava Collins",
  emailAddress: "ava.collins@example.com",
  contactNumber: "5550001111",
  userRole: "clientEmployee" as const,
};

const NEW_LAB = {
  firstName: "Harbour Dental Lab",
  emailAddress: "harbour@example.com",
  contactNumber: "5557654321",
  userRole: "serviceAdmin" as const,
  labCapacity: "10",
  country: "USA",
  stateName: "Oregon",
  city: "Portland",
  zipCode: "97201",
};

describe("deleting an employee", () => {
  it("removes the account, which can then no longer sign in", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createEmployee(EMPLOYEE);
    await acceptInvitationOf(created);
    await signInAs(ACCOUNTS.clientAdmin);

    await deleteEmployee(created.account._id);

    expect((await listEmployees()).map((user) => user._id)).not.toContain(created.account._id);
    await expectApiError(
      login({ emailAddress: EMPLOYEE.emailAddress, password: "invitee-pass-1" }),
      "USER_NOT_FOUND"
    );
  });

  it("ends the session the employee had open", async () => {
    await signInAs(ACCOUNTS.clientEmployee);
    const admin = await signInAs(ACCOUNTS.clientAdmin);
    const [employee] = await listEmployees();

    await deleteEmployee(employee._id);

    expect((await getProfile())._id).toBe(admin._id);
    await expectApiError(signInAs(ACCOUNTS.clientEmployee), "USER_NOT_FOUND");
  });

  it("frees the seat of the plan", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    const first = await createEmployee({ ...EMPLOYEE, emailAddress: "one@example.com" });
    await createEmployee({ ...EMPLOYEE, emailAddress: "two@example.com" });
    await expectApiError(
      createEmployee({ ...EMPLOYEE, emailAddress: "three@example.com" }),
      "PLAN_LIMIT"
    );

    await deleteEmployee(first.account._id);

    await expect(
      createEmployee({ ...EMPLOYEE, emailAddress: "three@example.com" })
    ).resolves.toBeDefined();
  });

  it("is refused for the employee of another admin", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const [employee] = await listEmployees();
    await signInAs(ACCOUNTS.otherClientAdmin);

    await expectApiError(deleteEmployee(employee._id), "NOT_FOUND");
  });
});

describe("deleting a lab", () => {
  it("removes a lab without history, with its employees", async () => {
    await signInAs(ACCOUNTS.admin);
    const { account } = await createLab(NEW_LAB);

    await deleteLab(account._id);

    expect((await listLabs()).map((lab) => lab._id)).not.toContain(account._id);
  });

  it("refuses a lab that has orders or invoices", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    await signInAs(ACCOUNTS.admin);

    await expectApiError(deleteLab(lab._id), "IN_USE");
    expect((await listLabs()).map((candidate) => candidate._id)).toContain(lab._id);
  });

  it("is for the platform admin only", async () => {
    const lab = await signInAs(ACCOUNTS.newLab);
    await signInAs(ACCOUNTS.employee);

    await expectApiError(deleteLab(lab._id), "UNAUTHORIZED");
  });
});

describe("deleting patients, dentists and services", () => {
  it("removes a patient without orders and keeps one with a case history", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const fresh = await createPatient({
      firstName: "Nora",
      lastName: "Whitfield",
      dateOfBirth: "",
      gender: "",
      notes: "",
    });
    const withOrders = (await findSeedOrder((order) => order.labId !== "")).patientId;
    await signInAs(ACCOUNTS.clientAdmin);

    await deletePatient(fresh._id);
    expect((await listPatients()).map((patient) => patient._id)).not.toContain(fresh._id);

    const ordered = (await listPatients()).find((patient) => patient._id === withOrders);
    if (ordered) await expectApiError(deletePatient(ordered._id), "IN_USE");
  });

  it("does not let a lab delete another lab's patient", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const [patient] = await listPatients();
    await signInAs(ACCOUNTS.otherClientAdmin);

    await expectApiError(deletePatient(patient._id), "NOT_FOUND");
  });

  it("removes a dentist without orders and keeps one named on orders", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const fresh = await createDentist({
      name: "Dr. Elena Park",
      clinicName: "Park Dental",
      contactNumber: "5552223333",
      emailAddress: "elena.park@example.com",
      licenseNumber: "LIC-9001",
    });

    await deleteDentist(fresh._id);
    expect((await listDentists()).map((dentist) => dentist._id)).not.toContain(fresh._id);

    const order = await findSeedOrder((candidate) => candidate.dentistId !== "");
    await expectApiError(deleteDentist(order.dentistId), "IN_USE");
  });

  it("removes a service that was never ordered and keeps one that was", async () => {
    await signInAs(ACCOUNTS.admin);
    const fresh = await createProduct({
      name: "Sports guard",
      category: "appliance",
      unit: "arch",
      unitPrice: "75",
      turnaroundDays: "4",
      detailForm: "none",
      active: true,
    });

    await deleteProduct(fresh._id);
    const products = await listProducts();
    expect(products.map((product) => product._id)).not.toContain(fresh._id);

    const crown = products.find((product) => product.key === "crown");
    if (!crown) throw new Error("The catalogue has no crown");
    await expectApiError(deleteProduct(crown._id), "IN_USE");
  });

  it("keeps the catalogue to the platform admin", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const [product] = await listProducts();

    await expectApiError(deleteProduct(product._id), "UNAUTHORIZED");
  });
});

describe("notification preferences", () => {
  it("stop the kinds of notification a user switched off", async () => {
    const order = await findSeedOrder((candidate) => candidate.status === "IN PROCESS");
    await signInAs(ACCOUNTS.admin);
    const before = (await listNotifications()).length;
    const updated = await updateNotificationPreferences({
      order_created: true,
      status_changed: true,
      message: false,
      order_cancelled: true,
    });
    expect(updated.preferences.notifications.message).toBe(false);

    await signInAs(ACCOUNTS.employee);
    await sendMessage(order.orderId, { message: "Is the shade confirmed?" });
    await cancelOrder(order.orderId, { reason: "Ordered twice" });

    await signInAs(ACCOUNTS.admin);
    const received = (await listNotifications()).slice(
      0,
      (await listNotifications()).length - before
    );
    expect(received.map((notification) => notification.type)).toEqual(["order_cancelled"]);
  });
});

describe("the audit log", () => {
  it("records sign-ins, failed sign-ins and administrative changes", async () => {
    await expectApiError(
      login({ emailAddress: ACCOUNTS.clientAdmin, password: "not-the-password" }),
      "WRONG_PASSWORD"
    );
    await signInAs(ACCOUNTS.clientAdmin);
    await createEmployee(EMPLOYEE);
    await signInAs(ACCOUNTS.admin);

    const actions = (await listAuditLogs()).map((entry) => entry.action);

    expect(actions).toEqual(
      expect.arrayContaining(["auth.login_failed", "auth.login", "user.invited"])
    );
    const invited = (await listAuditLogs()).find((entry) => entry.action === "user.invited");
    expect(invited).toMatchObject({
      actorName: "Smile Dental Clinic",
      actorRole: "clientAdmin",
      entityType: "user",
      summary: `Invited ${EMPLOYEE.emailAddress} as Client Lab Employee`,
    });
  });

  it("records a new lab signing up", async () => {
    await signup({
      firstName: "Riverside Dental",
      emailAddress: "riverside@example.com",
      contactNumber: "5551234567",
      userRole: "clientAdmin",
      planId: "starter",
      password: "riverside-pass",
      confirmPassword: "riverside-pass",
      acceptTerms: true,
    });
    await signInAs(ACCOUNTS.admin);

    expect((await listAuditLogs()).map((entry) => entry.action)).toContain("auth.signup");
  });

  it.each([ACCOUNTS.employee, ACCOUNTS.clientAdmin, ACCOUNTS.serviceAdmin])(
    "is not for %s",
    async (email) => {
      await signInAs(email);

      await expectApiError(listAuditLogs(), "UNAUTHORIZED");
    }
  );
});

describe("the contact form", () => {
  const MESSAGE = {
    name: "Jordan Reyes",
    emailAddress: "jordan@example.com",
    subject: "Question about plans",
    message: "Can a lab have more than ten employees on Pro?",
  };

  it("takes a message from anybody and shows it to platform staff", async () => {
    await sendContactMessage(MESSAGE);
    await signInAs(ACCOUNTS.employee);

    const [message] = await listContactMessages();

    expect(message).toMatchObject(MESSAGE);
    await deleteContactMessage(message._id);
    expect(await listContactMessages()).toHaveLength(0);
  });

  it("rejects a message that is too short", async () => {
    await expect(sendContactMessage({ ...MESSAGE, message: "Hi" })).rejects.toThrow(
      "Message must have at least 10 characters"
    );
  });

  it("keeps the inbox to platform staff", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(listContactMessages(), "UNAUTHORIZED");
  });
});

describe("the malware scan of uploads", () => {
  it("rejects the scanner test file before anything is stored", async () => {
    const file = new File(["X5O!P%@AP"], "eicar-test.pdf", { type: "application/pdf" });

    const rejection = await storeFile(file).catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(FileRejectedError);
    expect(describeFileError(rejection)).toBe("The malware scan rejected this file");
  });

  it("opens only files whose scan found nothing", async () => {
    const file: OrderFile = { id: "1", name: "scan.stl", size: 1, type: "", kind: "scan" };

    expect(isFileAvailable(file)).toBe(true);
    expect(isFileAvailable({ ...file, scan: "clean" })).toBe(true);
    expect(isFileAvailable({ ...file, scan: "pending" })).toBe(false);
    await expectApiError(loadFile({ ...file, scan: "rejected" }), "VALIDATION");
  });
});
