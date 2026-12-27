"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { isDbStorageEvent } from "@/lib/mock/db";
import { queryKeys } from "@/lib/query-keys";

import { listNotifications, markAllNotificationsRead, markNotificationRead } from "./api";

/** How often the list is refreshed. A real backend would push instead. */
const POLL_INTERVAL_MS = 15_000;

export function useNotificationsQuery() {
  const queryClient = useQueryClient();

  // Another tab signed in as someone else may have caused a notification.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (isDbStorageEvent(event)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [queryClient]);

  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: listNotifications,
    refetchInterval: POLL_INTERVAL_MS,
    staleTime: 0,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
}
