export const NOTIFICATION_TYPES = [
  "order_created",
  "status_changed",
  "message",
  "order_cancelled",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Something that happened on an order, addressed to one user. */
export interface Notification {
  _id: string;
  /** `_id` of the user it is for. */
  userId: string;
  type: NotificationType;
  /** Human readable order number it links to. */
  orderId: number;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}
