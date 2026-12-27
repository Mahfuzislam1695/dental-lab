import { z } from "zod";

import { nameSchema } from "@/lib/validation";
import { DETAIL_FORMS, PRODUCT_CATEGORIES, PRODUCT_UNITS } from "@/types/product";

/** Form values are text; the API converts price and days to numbers. */
export const productSchema = z.object({
  name: nameSchema("Service name"),
  category: z.enum(PRODUCT_CATEGORIES, "Category is required"),
  unit: z.enum(PRODUCT_UNITS, "Unit is required"),
  unitPrice: z
    .string()
    .trim()
    .min(1, "Price is required")
    .regex(/^\d+(\.\d{1,2})?$/, "Price must be a positive amount")
    .refine((value) => Number(value) > 0, "Price must be greater than zero"),
  turnaroundDays: z
    .string()
    .trim()
    .min(1, "Turnaround is required")
    .regex(/^[1-9]\d*$/, "Turnaround must be a whole number of days"),
  detailForm: z.enum(DETAIL_FORMS),
  active: z.boolean(),
});

export type ProductInput = z.infer<typeof productSchema>;
