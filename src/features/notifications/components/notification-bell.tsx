"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";

import { ErrorState, LoadingState } from "@/components/shared/states";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import type { Notification } from "@/types/notification";

import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "../queries";
import { NotificationList } from "./notification-list";

/** The badge stops counting here; the list itself is capped as well. */
const MAX_BADGE_COUNT = 99;

/** Bell with the number of unread notifications; opens the list in a popover. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data: notifications, isPending } = useNotificationsQuery();
  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();

  const unreadCount = notifications?.filter(({ readAt }) => readAt === null).length ?? 0;

  const openNotification = (notification: Notification) => {
    setOpen(false);
    if (notification.readAt !== null) return;
    markRead.mutate(notification._id, {
      onError: () => toast.error("The notification could not be marked as read."),
    });
  };

  const markAll = () => {
    markAllRead.mutate(undefined, {
      onError: () => toast.error("The notifications could not be marked as read."),
    });
  };

  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next)}>
      <PopoverTrigger
        aria-label={
          unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications, none unread"
        }
        className="relative flex size-9 items-center justify-center rounded-lg border border-rule bg-surface text-ink-soft transition-colors hover:bg-pale-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid-fg"
      >
        <Bell className="size-5" />
        {unreadCount > 0 && (
          <span
            aria-hidden
            className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] leading-none font-semibold text-white"
          >
            {unreadCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unreadCount}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] gap-0 p-0">
        <div className="flex min-h-11 items-center justify-between gap-2 border-b border-rule px-3 py-2">
          <PopoverTitle className="text-ink">Notifications</PopoverTitle>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAll}
              disabled={markAllRead.isPending}
              className="rounded text-[13px] font-medium text-brand-solid-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid-fg disabled:opacity-70"
            >
              Mark all as read
            </button>
          )}
        </div>
        {notifications ? (
          <NotificationList notifications={notifications} onOpen={openNotification} />
        ) : isPending ? (
          <LoadingState label="Loading notifications" />
        ) : (
          <ErrorState description="The notifications could not be loaded. Please try again." />
        )}
      </PopoverContent>
    </Popover>
  );
}
