import { z } from "zod";

import {
  addressSchema,
  contactNumberSchema,
  emailSchema,
  nameSchema,
  requiredAddressSchema,
} from "@/lib/validation";
import { ACCOUNT_STATUSES, TOOTH_NUMBERING_SYSTEMS, USER_ROLES } from "@/types/user";

const profileFields = {
  firstName: nameSchema("Full Name"),
  emailAddress: emailSchema,
  contactNumber: contactNumberSchema,
};

export const createEmployeeSchema = z.object({
  ...profileFields,
  userRole: z.enum(USER_ROLES, "User role is required"),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  ...profileFields,
  firstName: nameSchema("First Name"),
  userRole: z.enum(USER_ROLES, "User role is required"),
  status: z.enum(ACCOUNT_STATUSES, "Active status is required"),
});

export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

/**
 * "My profile": everyone edits name/email/phone and how tooth numbers are shown;
 * lab and platform admins also their address.
 */
export const updateProfileSchema = z.object({
  ...profileFields,
  firstName: nameSchema("First Name"),
  toothNumbering: z.enum(TOOTH_NUMBERING_SYSTEMS),
  ...addressSchema.shape,
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/** The "My profile" form of an admin, who has to keep the address complete. */
export const updateAdminProfileSchema = z.object({
  ...updateProfileSchema.shape,
  ...requiredAddressSchema.shape,
});

const passwordField = (label: string) => z.string().min(1, `${label} is required`);

/** Passwords people choose from now on. Sign-in accepts at most 20 characters. */
export const NEW_PASSWORD_MIN_LENGTH = 8;

export const newPasswordField = (label: string) =>
  passwordField(label)
    .min(NEW_PASSWORD_MIN_LENGTH, `${label} must be at least ${NEW_PASSWORD_MIN_LENGTH} characters`)
    .max(20, `${label} must be at most 20 characters`);

/**
 * The fields of the "Password Reset" form on their own. The form reports a
 * mismatch between the two new passwords as a toast, as the previous app did,
 * so that rule lives in `changePasswordSchema` only.
 */
export const changePasswordFormSchema = z.object({
  currentPassword: passwordField("Password"),
  newPassword: newPasswordField("New Password"),
  conPassword: passwordField("Confirm Password"),
});

export const changePasswordSchema = changePasswordFormSchema.refine(
  (value) => value.newPassword === value.conPassword,
  { path: ["conPassword"], error: "Passwords do not match" }
);

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** One switch per kind of order notification. */
export const notificationPreferencesSchema = z.object({
  order_created: z.boolean(),
  status_changed: z.boolean(),
  message: z.boolean(),
  order_cancelled: z.boolean(),
});
export type NotificationPreferencesInput = z.infer<typeof notificationPreferencesSchema>;
