import { z } from "zod";

import { orderFileSchema } from "@/features/orders/schemas";

/** A chat message needs some text, an attachment, or both. */
export const messageSchema = z
  .object({
    message: z.string().trim(),
    messageFile: orderFileSchema.optional(),
  })
  .refine((value) => value.message.length > 0 || value.messageFile !== undefined, {
    path: ["message"],
    message: "Message is required",
  });

export type MessageInput = z.infer<typeof messageSchema>;
