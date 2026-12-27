"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { deleteContactMessage, listContactMessages, sendContactMessage } from "./api";

export function useSendContactMessageMutation() {
  return useMutation({ mutationFn: sendContactMessage });
}

export function useContactMessagesQuery() {
  return useQuery({ queryKey: queryKeys.contactMessages, queryFn: listContactMessages });
}

export function useDeleteContactMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteContactMessage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.contactMessages }),
  });
}
