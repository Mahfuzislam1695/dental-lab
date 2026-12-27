import { z } from "zod";

export const specificationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .min(3, "Title must have at least 3 characters"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .min(3, "Description must have at least 3 characters"),
});

export type SpecificationInput = z.infer<typeof specificationSchema>;
