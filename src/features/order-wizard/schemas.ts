import { z } from "zod";

import { orderDraftSchema } from "@/features/orders/schemas";

/** The part of the order form typed in by hand; services and files are tracked separately. */
export const orderFormSchema = orderDraftSchema
  .pick({
    patientId: true,
    dentistId: true,
    labSpecificationId: true,
    dueDate: true,
    priority: true,
    shippingMethod: true,
  })
  .extend({
    prescriptionComments: z
      .string()
      .trim()
      .refine(
        (value) => value.length === 0 || value.length >= 3,
        "Comments must be at least 3 characters"
      ),
  });

export type OrderFormValues = z.infer<typeof orderFormSchema>;

/** What is ordered for the picked teeth or arches; the targets come from the chart. */
export const serviceOptionsSchema = z.object({
  productId: z.string().min(1),
  serviceType: z.string(),
  brand_type: z.string(),
  note: z.string().trim(),
});

export type ServiceOptions = z.infer<typeof serviceOptionsSchema>;
