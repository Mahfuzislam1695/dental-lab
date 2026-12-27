"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { changePlan, getBillingOverview } from "./api";

export function useBillingQuery() {
  return useQuery({ queryKey: queryKeys.billing, queryFn: getBillingOverview });
}

export function useChangePlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changePlan,
    onSuccess: (overview) => queryClient.setQueryData(queryKeys.billing, overview),
  });
}
