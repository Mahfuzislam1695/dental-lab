import { describe, expect, it } from "vitest";

import { ACCOUNTS, expectApiError, signInAs } from "@/test/helpers";

import {
  createSpecification,
  deleteSpecification,
  getSpecification,
  listSpecifications,
  updateSpecification,
} from "./api";

const INPUT = { title: "Zirconia shade guide", description: "Use the VITA classical shade guide." };

describe("specifications", () => {
  it("are created and listed for the signed-in client lab", async () => {
    await signInAs(ACCOUNTS.clientAdmin);

    const created = await createSpecification(INPUT);

    expect(created).toMatchObject(INPUT);
    expect((await listSpecifications()).map((item) => item._id)).toContain(created._id);
  });

  it("are shared with the employees of the lab", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createSpecification(INPUT);

    await signInAs(ACCOUNTS.clientEmployee);

    expect(await getSpecification(created._id)).toEqual(created);
  });

  it("stay hidden from another client lab", async () => {
    await signInAs(ACCOUNTS.clientAdmin);
    const created = await createSpecification(INPUT);

    await signInAs(ACCOUNTS.otherClientAdmin);

    await expectApiError(getSpecification(created._id), "NOT_FOUND");
    expect((await listSpecifications()).map((item) => item._id)).not.toContain(created._id);
  });

  it.each([ACCOUNTS.serviceAdmin, ACCOUNTS.serviceEmployee])(
    "are closed to %s, which places no orders",
    async (email) => {
      await signInAs(ACCOUNTS.clientAdmin);
      const created = await createSpecification(INPUT);

      await signInAs(email);

      await expectApiError(listSpecifications(), "UNAUTHORIZED");
      await expectApiError(getSpecification(created._id), "UNAUTHORIZED");
      await expectApiError(createSpecification(INPUT), "UNAUTHORIZED");
      await expectApiError(updateSpecification(created._id, INPUT), "UNAUTHORIZED");
      await expectApiError(deleteSpecification(created._id), "UNAUTHORIZED");
    }
  );
});
