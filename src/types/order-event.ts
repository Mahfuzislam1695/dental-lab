import type { OrderStatus } from "./order";
import type { UserRole } from "./user";

export const ORDER_EVENT_TYPES = [
  "created",
  "status_changed",
  "details_updated",
  "shipped",
  "cancelled",
  "auto_completed",
  "payout_updated",
  "reassigned",
  "remake_created",
] as const;

export type OrderEventType = (typeof ORDER_EVENT_TYPES)[number];

/** One entry of an order's activity log. Entries are only ever appended. */
export interface OrderEvent {
  _id: string;
  /** Human readable order number the entry belongs to. */
  orderId: number;
  type: OrderEventType;
  /** `_id` of the user who did it; `null` for the system. */
  actorId: string | null;
  /** Role of the actor at that time; `null` for the system. */
  actorRole: UserRole | null;
  fromStatus?: OrderStatus;
  toStatus?: OrderStatus;
  /** Extra detail, e.g. the tracking number or the reason of a cancellation. */
  note?: string;
  createdAt: string;
}
