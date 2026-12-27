"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { PLANS } from "@/config/plans";
import { queryKeys } from "@/lib/query-keys";
import type { BillingOverview, PlanCapability, PlanId } from "@/types/billing";

import {
  changePlan,
  getBillingOverview,
  getEntitlements,
  getSubscriptionReport,
  listPlans,
  removePaymentMethod,
  savePaymentMethod,
  updatePlan,
} from "./api";
import type { PlanInput } from "./schemas";

export function useBillingQuery() {
  return useQuery({ queryKey: queryKeys.billing, queryFn: getBillingOverview });
}

/**
 * The plans on offer. Until the stored plans are read, the plans a fresh
 * installation starts with stand in, so pricing never shows a spinner.
 */
export function usePlansQuery() {
  return useQuery({
    queryKey: queryKeys.plans,
    queryFn: listPlans,
    placeholderData: [...PLANS],
  });
}

/** What the signed-in user's plan unlocks. */
export function useEntitlementsQuery() {
  return useQuery({ queryKey: queryKeys.entitlements, queryFn: getEntitlements });
}

/** Whether the signed-in user's plan includes a capability; `undefined` while that is loading. */
export function useCapability(capability: PlanCapability): boolean | undefined {
  return useEntitlementsQuery().data?.capabilities.includes(capability);
}

/** Stores the new overview; what the plan unlocks may have changed with it. */
function storeOverview(queryClient: QueryClient, overview: BillingOverview): Promise<void> {
  queryClient.setQueryData(queryKeys.billing, overview);
  return queryClient.invalidateQueries({ queryKey: queryKeys.entitlements });
}

export function useChangePlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changePlan,
    onSuccess: (overview) => storeOverview(queryClient, overview),
  });
}

export function useSavePaymentMethodMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: savePaymentMethod,
    onSuccess: (overview) => storeOverview(queryClient, overview),
  });
}

export function useRemovePaymentMethodMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removePaymentMethod,
    onSuccess: (overview) => storeOverview(queryClient, overview),
  });
}

export function useSubscriptionReportQuery() {
  return useQuery({ queryKey: queryKeys.subscriptionReport, queryFn: getSubscriptionReport });
}

export function useUpdatePlanMutation(id: PlanId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PlanInput) => updatePlan(id, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.plans }),
        queryClient.invalidateQueries({ queryKey: queryKeys.subscriptionReport }),
      ]),
  });
}
