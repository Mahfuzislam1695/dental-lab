"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { listMessages, sendMessage } from "./api";
import type { MessageInput } from "./schemas";

export function useMessagesQuery(orderId: number) {
  return useQuery({
    queryKey: queryKeys.messages(orderId),
    queryFn: () => listMessages(orderId),
    enabled: Number.isInteger(orderId),
  });
}

export function useSendMessageMutation(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: MessageInput) => sendMessage(orderId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.messages(orderId) }),
  });
}
