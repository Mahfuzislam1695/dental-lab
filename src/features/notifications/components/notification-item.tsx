import Link from "next/link";
import { formatDistanceToNow } from "date-fns";

import { cn } from "@/lib/utils";
import type { Notification } from "@/types/notification";

interface NotificationItemProps {
  notification: Notification;
  /** Called when the item is followed to its order. */
  onOpen: (notification: Notification) => void;
}

/** One notification, linking to the order it is about. */
export function NotificationItem({ notification, onOpen }: NotificationItemProps) {
  const { orderId, title, body, createdAt, readAt } = notification;
  const unread = readAt === null;

  return (
    <Link
      href={`/order/${orderId}`}
      onClick={() => onOpen(notification)}
      className={cn(
        "flex gap-2 px-3 py-2.5 text-left transition-colors hover:bg-pale-button focus-visible:bg-pale-button focus-visible:outline-none",
        unread && "bg-file-row"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-1.5 size-2 shrink-0 rounded-full",
          unread ? "bg-brand" : "bg-transparent"
        )}
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={cn("wrap-anywhere text-ink", unread ? "font-semibold" : "font-medium")}>
          {unread && <span className="sr-only">Unread: </span>}
          {title}
        </span>
        <span className="wrap-anywhere text-ink-soft">{body}</span>
        <time dateTime={createdAt} className="text-xs text-label">
          {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
        </time>
      </span>
    </Link>
  );
}
