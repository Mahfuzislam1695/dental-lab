import { readDb, updateDb } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { latency } from "@/lib/mock/latency";
import type { Notification } from "@/types/notification";

/** The newest notifications kept per user; older ones are dropped. */
const MAX_NOTIFICATIONS = 50;

/** The signed-in user's notifications, newest first. */
export async function listNotifications(): Promise<Notification[]> {
  await latency(150);
  const db = readDb();
  const me = requireCurrentUser(db);
  return db.notifications
    .filter((notification) => notification.userId === me._id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX_NOTIFICATIONS);
}

export async function markNotificationRead(id: string): Promise<void> {
  await latency(150);
  updateDb((db) => {
    const me = requireCurrentUser(db);
    const notification = db.notifications.find(
      (candidate) => candidate._id === id && candidate.userId === me._id
    );
    if (notification && !notification.readAt) notification.readAt = new Date().toISOString();
  });
}

export async function markAllNotificationsRead(): Promise<void> {
  await latency(150);
  updateDb((db) => {
    const me = requireCurrentUser(db);
    const readAt = new Date().toISOString();
    for (const notification of db.notifications) {
      if (notification.userId === me._id && !notification.readAt) notification.readAt = readAt;
    }
  });
}
