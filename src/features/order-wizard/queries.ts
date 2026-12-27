"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { OrderDraft } from "@/features/orders/schemas";
import { queryKeys } from "@/lib/query-keys";

import { checkout, getQuote } from "./api";

/** The price of the draft as the server computes it. */
export function useQuoteQuery(draft: OrderDraft) {
  return useQuery({
    queryKey: ["order-quote", draft],
    queryFn: () => getQuote(draft),
    staleTime: 0,
  });
}

export function useCheckoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: checkout,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.orders }),
        queryClient.invalidateQueries({ queryKey: queryKeys.labs }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: queryKeys.billing }),
      ]),
  });
}
