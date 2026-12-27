import { findVisibleOrder } from "@/features/orders/api";
import { ApiError } from "@/lib/api-error";
import { readDb, updateDb } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { notifyOrderParties } from "@/lib/mock/order-log";
import { getSenderLabel } from "@/lib/roles";
import type { Message } from "@/types/message";

import { messageSchema, type MessageInput } from "./schemas";
import { canSendMessages } from "./status/order-status";

/** Chat history of an order, oldest first. */
export async function listMessages(orderId: number): Promise<Message[]> {
  await latency();
  const db = readDb();
  findVisibleOrder(db, requireCurrentUser(db), orderId);
  return db.messages
    .filter((message) => message.orderId === orderId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function sendMessage(orderId: number, input: MessageInput): Promise<Message> {
  await latency();
  const data = messageSchema.parse(input);
  return updateDb((db) => {
    const user = requireCurrentUser(db);
    const order = findVisibleOrder(db, user, orderId);
    if (!canSendMessages(order.status)) {
      throw new ApiError("VALIDATION", "The chat of this order is closed");
    }
    const message: Message = {
      _id: createId(),
      orderId,
      sender: user._id,
      senderName: user.userRole,
      message: data.message,
      ...(data.messageFile && { messageFile: data.messageFile }),
      createdAt: new Date().toISOString(),
    };
    db.messages.push(message);
    notifyOrderParties(db, order, user._id, {
      type: "message",
      title: `New message on order #${orderId}`,
      body: `${getSenderLabel(user.userRole)} wrote a message.`,
    });
    return message;
  });
}
