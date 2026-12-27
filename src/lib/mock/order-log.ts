import type { Database } from "@/lib/mock/db";
import { getLabMembers, getPlatformUsers } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import type { NotificationType } from "@/types/notification";
import type { Order } from "@/types/order";
import type { OrderEvent, OrderEventType } from "@/types/order-event";
import type { User } from "@/types/user";

type EventDetails = Pick<OrderEvent, "fromStatus" | "toStatus" | "note">;

/** Appends an entry to an order's activity log. `actor` is `null` for the system. */
export function recordEvent(
  db: Database,
  order: Pick<Order, "orderId">,
  type: OrderEventType,
  actor: Pick<User, "_id" | "userRole"> | null,
  details: EventDetails = {}
): void {
  db.orderEvents.push({
    _id: createId(),
    orderId: order.orderId,
    type,
    actorId: actor?._id ?? null,
    actorRole: actor?.userRole ?? null,
    ...details,
    createdAt: new Date().toISOString(),
  });
}

interface Announcement {
  type: NotificationType;
  title: string;
  /** Must not name the patient or the dentist: service labs read it too. */
  body: string;
}

/**
 * Notifies everyone who works on an order: both labs and the platform staff,
 * except the person who caused the event.
 */
export function notifyOrderParties(
  db: Database,
  order: Pick<Order, "orderId" | "labId" | "serviceId">,
  actorId: string | null,
  announcement: Announcement
): void {
  const recipients = new Set(
    [
      ...getLabMembers(db, order.labId),
      ...getLabMembers(db, order.serviceId),
      ...getPlatformUsers(db),
    ]
      .filter(
        (user) =>
          user.status === "ACTIVE" &&
          user._id !== actorId &&
          // Each user chooses which kinds of notification to receive.
          user.preferences.notifications[announcement.type]
      )
      .map((user) => user._id)
  );
  const createdAt = new Date().toISOString();

  for (const userId of recipients) {
    db.notifications.push({
      _id: createId(),
      userId,
      orderId: order.orderId,
      readAt: null,
      createdAt,
      ...announcement,
    });
  }
}
