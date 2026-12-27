import { assertOrderable, insertOrder, quoteDraft } from "@/features/orders/api";
import type { OrderQuote } from "@/features/orders/pricing";
import { orderDraftSchema, type OrderDraft } from "@/features/orders/schemas";
import { chargeCard } from "@/features/payments/api";
import { ApiError } from "@/lib/api-error";
import { readDb, updateDb } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { latency } from "@/lib/mock/latency";
import { canPlaceOrders } from "@/lib/roles";
import type { CardInput } from "@/lib/payment";
import type { Order } from "@/types/order";

/** What a draft costs right now. The checkout shows this before the card is charged. */
export async function getQuote(draftInput: OrderDraft): Promise<OrderQuote> {
  await latency(150);
  const draft = orderDraftSchema.parse(draftInput);
  const db = readDb();
  const user = requireCurrentUser(db);
  if (!canPlaceOrders(user.userRole)) {
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return quoteDraft(db, draft);
}

/**
 * Charges the card and, once the payment succeeded, stores the order. Every
 * rule is checked before the charge, and the amount is always computed here.
 */
export async function checkout(input: { draft: OrderDraft; card: CardInput }): Promise<Order> {
  const draft = orderDraftSchema.parse(input.draft);
  const before = readDb();
  assertOrderable(before, requireCurrentUser(before), draft);

  const payment = await chargeCard(input.card);

  return updateDb((db) => insertOrder(db, requireCurrentUser(db), draft, payment));
}
