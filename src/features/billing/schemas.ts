import { z } from "zod";

import { PLAN_CAPABILITIES, PLAN_IDS } from "@/types/billing";

export const planIdSchema = z.enum(PLAN_IDS);

/** A limit typed into a form: a whole number, or nothing for "unlimited". */
const limitField = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d*$/, `${label} must be a whole number`)
    .refine((value) => value === "" || Number(value) <= 100_000, `${label} is too large`);

/** What the platform admin may change about a plan. Form values are text. */
export const planSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(40, "Name is too long"),
  description: z.string().trim().max(160, "Description is too long"),
  monthlyPrice: z
    .string()
    .trim()
    .min(1, "Price is required")
    .regex(/^\d+(\.\d{1,2})?$/, "Price must be an amount like 49 or 49.00")
    .refine((value) => Number(value) <= 100_000, "Price is too large"),
  seats: limitField("Employee accounts"),
  ordersPerMonth: limitField("Orders per month"),
  capabilities: z.array(z.enum(PLAN_CAPABILITIES)),
  /** One selling point per line. */
  features: z.string().max(600, "The feature list is too long"),
});

export type PlanInput = z.infer<typeof planSchema>;
