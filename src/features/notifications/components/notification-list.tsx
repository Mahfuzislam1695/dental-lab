import { EmptyState } from "@/components/shared/states";
import type { Notification } from "@/types/notification";

import { NotificationItem } from "./notification-item";

interface NotificationListProps {
  /** Newest first. */
  notifications: Notification[];
  onOpen: (notification: Notification) => void;
}

/** Scrollable list of notifications, or a note that there are none. */
export function NotificationList({ notifications, onOpen }: NotificationListProps) {
  if (notifications.length === 0) return <EmptyState title="No notifications" />;

  return (
    <ul className="max-h-96 divide-y divide-rule overflow-y-auto">
      {notifications.map((notification) => (
        <li key={notification._id}>
          <NotificationItem notification={notification} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
