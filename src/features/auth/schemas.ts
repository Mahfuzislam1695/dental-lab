import { z } from "zod";

import { LAB_TYPES } from "@/features/labs/schemas";
import { newPasswordField } from "@/features/users/schemas";
import { contactNumberSchema, emailSchema, nameSchema } from "@/lib/validation";
import { PLAN_IDS } from "@/types/billing";

export const loginSchema = z.object({
  emailAddress: emailSchema,
  password: z
    .string()
    .min(1, "Password is required")
    .min(4, "Password must have at least 4 characters")
    .max(20),
  /** Six-digit code of the authenticator app; needed only when the account uses one. */
  code: z.string().trim().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

const passwordsMatch = (value: { password: string; confirmPassword: string }): boolean =>
  value.password === value.confirmPassword;

const PASSWORD_MISMATCH = { path: ["confirmPassword"], error: "Passwords do not match" };

/** The box that accepts the terms of service and the privacy policy; it has to be ticked. */
const acceptTermsField = z.boolean().refine((accepted) => accepted, {
  error: "Please accept the terms and the privacy policy",
});

/** A lab registering itself. Capacity and address are completed after the first sign-in. */
export const signupSchema = z
  .object({
    firstName: nameSchema("Lab Name"),
    emailAddress: emailSchema,
    contactNumber: contactNumberSchema,
    userRole: z.enum(LAB_TYPES, "Lab type is required"),
    planId: z.enum(PLAN_IDS),
    password: newPasswordField("Password"),
    confirmPassword: z.string().min(1, "Confirm Password is required"),
    acceptTerms: acceptTermsField,
  })
  .refine(passwordsMatch, PASSWORD_MISMATCH);

export type SignupInput = z.infer<typeof signupSchema>;

export const forgotPasswordSchema = z.object({ emailAddress: emailSchema });

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: newPasswordField("Password"),
    confirmPassword: z.string().min(1, "Confirm Password is required"),
  })
  .refine(passwordsMatch, PASSWORD_MISMATCH);

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const newsletterSchema = z.object({ emailAddress: emailSchema });

export type NewsletterInput = z.infer<typeof newsletterSchema>;

export const verifyEmailSchema = z.object({ token: z.string().min(1) });
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

/** An invited person choosing the password of the account that was created for them. */
export const acceptInvitationSchema = z
  .object({
    token: z.string().min(1),
    password: newPasswordField("Password"),
    confirmPassword: z.string().min(1, "Confirm Password is required"),
    acceptTerms: acceptTermsField,
  })
  .refine(passwordsMatch, PASSWORD_MISMATCH);
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
