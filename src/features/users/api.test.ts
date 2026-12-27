import { describe, expect, it } from "vitest";

import { getProfile } from "@/features/auth/api";
import { DEFAULT_PASSWORD } from "@/lib/mock/seed";
import { ACCOUNTS, expectApiError, signInAs } from "@/test/helpers";
import type { UserRole } from "@/types/user";

import { changePassword, createEmployee, getEmployee, listEmployees, updateEmployee } from "./api";
import type { CreateEmployeeInput } from "./schemas";

const NEW_PASSWORD = "a-new-password";

/** Valid input for a new employee; each call with another `tag` gives another person. */
function employeeInput(userRole: UserRole, tag: string = "one"): CreateEmployeeInput {
  return {
    firstName: `Employee ${tag}`,
    emailAddress: `employee.${tag}@example.com`,
    contactNumber: "5550001111",
    userRole,
  };
}

describe("createEmployee", () => {
  it("creates the employee under the signed-in lab admin", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);

    const { account } = await createEmployee(employeeInput("clientEmployee"));

    expect(account).toMatchObject({
      firstName: "Employee one",
      emailAddress: "employee.one@example.com",
      userRole: "clientEmployee",
      status: "ACTIVE",
      createId: lab._id,
    });
    expect((await listEmployees()).map((employee) => employee._id)).toContain(account._id);
    expect(await getEmployee(account._id)).toEqual(account);
  });

  it("returns a temporary password that has to be changed", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    const { account, temporaryPassword } = await createEmployee(employeeInput("clientEmployee"));

    expect(temporaryPassword).toMatch(/^[A-Za-z0-9]{12}$/);
    expect(account.mustChangePassword).toBe(true);
    expect(account).not.toHaveProperty("password");
  });

  it("gives every employee another temporary password", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    const first = await createEmployee(employeeInput("clientEmployee", "one"));
    const second = await createEmployee(employeeInput("clientEmployee", "two"));

    expect(second.temporaryPassword).not.toBe(first.temporaryPassword);
  });

  it("lets the employee sign in with the temporary password", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const { account, temporaryPassword } = await createEmployee(employeeInput("clientEmployee"));

    const employee = await signInAs(account.emailAddress, temporaryPassword);

    expect(employee._id).toBe(account._id);
    expect(employee.mustChangePassword).toBe(true);
    await expectApiError(signInAs(account.emailAddress, DEFAULT_PASSWORD), "WRONG_PASSWORD");
  });

  it.each([
    [ACCOUNTS.admin, "employee"],
    [ACCOUNTS.clientAdmin, "clientEmployee"],
    [ACCOUNTS.serviceAdmin, "serviceEmployee"],
  ] as const)("lets %s create a %s", async (email, userRole) => {
    await signInAs(email);

    const { account } = await createEmployee(employeeInput(userRole));

    expect(account.userRole).toBe(userRole);
  });

  it.each([
    [ACCOUNTS.clientAdmin, "serviceEmployee"],
    [ACCOUNTS.clientAdmin, "employee"],
    [ACCOUNTS.clientAdmin, "clientAdmin"],
    [ACCOUNTS.clientAdmin, "admin"],
    [ACCOUNTS.serviceAdmin, "clientEmployee"],
    [ACCOUNTS.admin, "clientEmployee"],
    [ACCOUNTS.admin, "admin"],
  ] as const)("does not let %s create a %s", async (email, userRole) => {
    await signInAs(email);
    const before = await listEmployees();

    await expectApiError(createEmployee(employeeInput(userRole)), "VALIDATION");
    expect(await listEmployees()).toEqual(before);
  });

  it.each([
    [ACCOUNTS.employee, "employee"],
    [ACCOUNTS.clientEmployee, "clientEmployee"],
    [ACCOUNTS.serviceEmployee, "serviceEmployee"],
  ] as const)("does not let the employee %s create accounts", async (email, userRole) => {
    await signInAs(email);

    await expectApiError(createEmployee(employeeInput(userRole)), "VALIDATION");
    await expectApiError(signInAs("employee.one@example.com"), "USER_NOT_FOUND");
  });

  it("rejects an email address that is already in use", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    await expectApiError(
      createEmployee({ ...employeeInput("clientEmployee"), emailAddress: ACCOUNTS.serviceAdmin }),
      "DUPLICATE_EMAIL"
    );
    await expectApiError(
      createEmployee({ ...employeeInput("clientEmployee"), emailAddress: "CLIENT@DentalLab.com" }),
      "DUPLICATE_EMAIL"
    );
  });

  it("rejects the same new address twice", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    await createEmployee(employeeInput("clientEmployee"));

    await expectApiError(createEmployee(employeeInput("clientEmployee")), "DUPLICATE_EMAIL");
  });

  it("needs a session", async () => {
    await expectApiError(createEmployee(employeeInput("clientEmployee")), "UNAUTHORIZED");
  });
});

describe("employee seats of the plan", () => {
  it("stops the lab on the Starter plan at two employees", async () => {
    await signInAs(ACCOUNTS.otherClientAdmin);
    expect(await listEmployees()).toEqual([]);

    await createEmployee(employeeInput("clientEmployee", "one"));
    await createEmployee(employeeInput("clientEmployee", "two"));

    await expectApiError(createEmployee(employeeInput("clientEmployee", "three")), "PLAN_LIMIT");
    expect(await listEmployees()).toHaveLength(2);
    await expectApiError(signInAs("employee.three@example.com"), "USER_NOT_FOUND");
  });

  it("applies to service labs as well", async () => {
    await signInAs(ACCOUNTS.otherServiceAdmin);
    await createEmployee(employeeInput("serviceEmployee", "one"));
    await createEmployee(employeeInput("serviceEmployee", "two"));

    await expectApiError(createEmployee(employeeInput("serviceEmployee", "three")), "PLAN_LIMIT");
  });

  it("allows the lab on the Pro plan more than two employees", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    for (const tag of ["one", "two", "three"]) {
      await createEmployee(employeeInput("clientEmployee", tag));
    }

    expect(await listEmployees()).toHaveLength(4);
  });

  it("stops the lab on the Pro plan at ten employees", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const seatsTaken = (await listEmployees()).length;
    for (let seat = seatsTaken; seat < 10; seat++) {
      await createEmployee(employeeInput("clientEmployee", `seat${seat}`));
    }

    await expectApiError(createEmployee(employeeInput("clientEmployee", "eleven")), "PLAN_LIMIT");
    expect(await listEmployees()).toHaveLength(10);
  });

  it("does not limit the platform admin", async () => {
    await signInAs(ACCOUNTS.admin);
    const before = (await listEmployees()).length;

    for (let index = 0; index < 12; index++) {
      await createEmployee(employeeInput("employee", `staff${index}`));
    }

    expect(await listEmployees()).toHaveLength(before + 12);
  });
});

describe("reading employees", () => {
  it("lists only the employees of the signed-in admin", async () => {
    const lab = await signInAs(ACCOUNTS.clientAdmin);
    const employees = await listEmployees();

    expect(employees.map((employee) => employee.emailAddress)).toEqual([ACCOUNTS.clientEmployee]);
    expect(employees.every((employee) => employee.createId === lab._id)).toBe(true);
    expect(employees[0]).not.toHaveProperty("password");
  });

  it("hides the employee of another lab behind NOT_FOUND", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const [employee] = await listEmployees();
    await signInAs(ACCOUNTS.serviceAdmin);

    await expectApiError(getEmployee(employee._id), "NOT_FOUND");
  });
});

describe("updateEmployee", () => {
  /** The seeded platform employee, read as the platform admin (who stays signed in). */
  async function platformEmployee() {
    await signInAs(ACCOUNTS.admin);
    const employee = (await listEmployees()).find(
      (candidate) => candidate.emailAddress === ACCOUNTS.employee
    );
    if (!employee) throw new Error("The seed has no platform employee");
    return employee;
  }

  it("lets the platform admin promote an employee to admin", async () => {
    const employee = await platformEmployee();

    const updated = await updateEmployee(employee._id, {
      firstName: employee.firstName,
      emailAddress: employee.emailAddress,
      contactNumber: employee.contactNumber,
      userRole: "admin",
      status: "ACTIVE",
    });

    expect(updated.userRole).toBe("admin");
  });

  it.each(["clientAdmin", "serviceAdmin", "clientEmployee", "serviceEmployee"] as const)(
    "does not move a platform employee to the lab role %s",
    async (userRole) => {
      const employee = await platformEmployee();

      const updated = await updateEmployee(employee._id, {
        firstName: employee.firstName,
        emailAddress: employee.emailAddress,
        contactNumber: employee.contactNumber,
        userRole,
        status: "ACTIVE",
      });

      expect(updated.userRole).toBe("employee");
    }
  );

  it("does not let a lab admin change the role of an employee", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const [employee] = await listEmployees();
    if (!employee) throw new Error("The seed has no client lab employee");

    const updated = await updateEmployee(employee._id, {
      firstName: employee.firstName,
      emailAddress: employee.emailAddress,
      contactNumber: employee.contactNumber,
      userRole: "clientAdmin",
      status: "ACTIVE",
    });

    expect(updated.userRole).toBe("clientEmployee");
  });
});

describe("changePassword", () => {
  it("clears the must-change flag of an account with a temporary password", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const { account, temporaryPassword } = await createEmployee(employeeInput("clientEmployee"));
    await signInAs(account.emailAddress, temporaryPassword);

    const updated = await changePassword({
      currentPassword: temporaryPassword,
      newPassword: NEW_PASSWORD,
      conPassword: NEW_PASSWORD,
    });

    expect(updated.mustChangePassword).toBe(false);
    expect((await getProfile()).mustChangePassword).toBe(false);
  });

  it("replaces the password", async () => {
    await signInAs(ACCOUNTS.clientEmployee);

    await changePassword({
      currentPassword: DEFAULT_PASSWORD,
      newPassword: NEW_PASSWORD,
      conPassword: NEW_PASSWORD,
    });

    await expect(signInAs(ACCOUNTS.clientEmployee, NEW_PASSWORD)).resolves.toMatchObject({
      emailAddress: ACCOUNTS.clientEmployee,
    });
    await expectApiError(signInAs(ACCOUNTS.clientEmployee, DEFAULT_PASSWORD), "WRONG_PASSWORD");
  });

  it("changes only the signed-in user's password", async () => {
    await signInAs(ACCOUNTS.clientEmployee);
    await changePassword({
      currentPassword: DEFAULT_PASSWORD,
      newPassword: NEW_PASSWORD,
      conPassword: NEW_PASSWORD,
    });

    await expect(signInAs(ACCOUNTS.clientAdmin, DEFAULT_PASSWORD)).resolves.toBeDefined();
  });

  it("rejects a wrong current password and keeps the old one", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const { account, temporaryPassword } = await createEmployee(employeeInput("clientEmployee"));
    await signInAs(account.emailAddress, temporaryPassword);

    await expectApiError(
      changePassword({
        currentPassword: "not-the-password",
        newPassword: NEW_PASSWORD,
        conPassword: NEW_PASSWORD,
      }),
      "INVALID_CURRENT_PASSWORD"
    );

    expect((await getProfile()).mustChangePassword).toBe(true);
    await expectApiError(signInAs(account.emailAddress, NEW_PASSWORD), "WRONG_PASSWORD");
    await expect(signInAs(account.emailAddress, temporaryPassword)).resolves.toBeDefined();
  });

  it("rejects a confirmation that does not match", async () => {
    await signInAs(ACCOUNTS.clientEmployee);

    await expect(
      changePassword({
        currentPassword: DEFAULT_PASSWORD,
        newPassword: NEW_PASSWORD,
        conPassword: "something-else",
      })
    ).rejects.toThrow("Passwords do not match");
    await expect(signInAs(ACCOUNTS.clientEmployee, DEFAULT_PASSWORD)).resolves.toBeDefined();
  });

  it("rejects a new password shorter than eight characters", async () => {
    await signInAs(ACCOUNTS.clientEmployee);

    await expect(
      changePassword({
        currentPassword: DEFAULT_PASSWORD,
        newPassword: "short",
        conPassword: "short",
      })
    ).rejects.toThrow("New Password must be at least 8 characters");
  });

  it("needs a session", async () => {
    await expectApiError(
      changePassword({
        currentPassword: DEFAULT_PASSWORD,
        newPassword: NEW_PASSWORD,
        conPassword: NEW_PASSWORD,
      }),
      "UNAUTHORIZED"
    );
  });
});
