import { z } from "zod";

import {
  addressSchema,
  contactNumberSchema,
  emailSchema,
  nameSchema,
  requiredAddressSchema,
} from "@/lib/validation";
import { ACCOUNT_STATUSES } from "@/types/user";

export const LAB_TYPES = ["clientAdmin", "serviceAdmin"] as const;

export type LabType = (typeof LAB_TYPES)[number];

export const LAB_TYPE_LABELS: Record<LabType, string> = {
  clientAdmin: "Client Lab",
  serviceAdmin: "Service Lab",
};

const contactFields = {
  emailAddress: emailSchema,
  contactNumber: contactNumberSchema,
};

/** The add form and the edit forms word their name errors differently. */
const newLabFields = { firstName: nameSchema("Lab Name"), ...contactFields };
const existingLabFields = { firstName: nameSchema("First Name"), ...contactFields };

/** Capacity arrives from a text input; empty means "not set". */
const capacityField = z.string().trim().regex(/^\d*$/, "Lab Capacity must be a non-negative value");

function requireCapacityForServiceLabs(
  value: { userRole: LabType; labCapacity: string },
  ctx: z.RefinementCtx
): void {
  if (value.userRole === "serviceAdmin" && value.labCapacity === "") {
    ctx.addIssue({
      code: "custom",
      path: ["labCapacity"],
      message: "Lab Capacity is required",
    });
  }
}

export const createLabSchema = z
  .object({
    ...newLabFields,
    userRole: z.enum(LAB_TYPES, "Lab type is required"),
    labCapacity: capacityField,
    ...addressSchema.shape,
  })
  .superRefine(requireCapacityForServiceLabs);

export type CreateLabInput = z.infer<typeof createLabSchema>;

export const updateLabSchema = z
  .object({
    ...existingLabFields,
    userRole: z.enum(LAB_TYPES),
    labCapacity: capacityField,
    status: z.enum(ACCOUNT_STATUSES, "Active status is required"),
    ...requiredAddressSchema.shape,
  })
  .superRefine(requireCapacityForServiceLabs);

export type UpdateLabInput = z.infer<typeof updateLabSchema>;

/** A lab admin completing or editing their own lab's details. */
export const ownLabSchema = z.object({
  ...existingLabFields,
  ...requiredAddressSchema.shape,
});

export type OwnLabInput = z.infer<typeof ownLabSchema>;
