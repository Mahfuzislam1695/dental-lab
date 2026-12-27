"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import type { PayoutStatus } from "@/types/order";

import {
  cancelOrder,
  getOrder,
  getRemakeInfo,
  listOrderEvents,
  listOrders,
  listPayoutOrders,
  reassignOrder,
  requestRemake,
  setPayoutStatus,
  updateOrderDetails,
  updateOrderRequest,
  updateOrderStatus,
} from "./api";
import type {
  CancelOrderInput,
  ReassignOrderInput,
  RemakeInput,
  UpdateOrderDetailsInput,
  UpdateOrderRequestInput,
  UpdateOrderStatusInput,
} from "./schemas";

export function useOrdersQuery() {
  return useQuery({ queryKey: queryKeys.orders, queryFn: listOrders });
}

export function useOrderQuery(orderId: number) {
  return useQuery({
    queryKey: queryKeys.order(orderId),
    queryFn: () => getOrder(orderId),
    enabled: Number.isInteger(orderId),
  });
}

export function usePayoutOrdersQuery() {
  return useQuery({ queryKey: queryKeys.payout, queryFn: listPayoutOrders });
}

/** The activity log of an order, oldest first. */
export function useOrderEventsQuery(orderId: number) {
  return useQuery({
    queryKey: queryKeys.orderEvents(orderId),
    queryFn: () => listOrderEvents(orderId),
    enabled: Number.isInteger(orderId),
  });
}

/**
 * Every order view (list, details, payout), each lab's free capacity, the
 * activity log and the notifications depend on order state.
 */
function useInvalidateOrders(orderId: number) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.orders }),
      queryClient.invalidateQueries({ queryKey: queryKeys.orderEvents(orderId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.labs }),
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
      queryClient.invalidateQueries({ queryKey: queryKeys.remakeInfo(orderId) }),
    ]);
}

export function useUpdateOrderStatusMutation(orderId: number) {
  const invalidate = useInvalidateOrders(orderId);
  return useMutation({
    mutationFn: (input: UpdateOrderStatusInput) => updateOrderStatus(orderId, input),
    onSuccess: invalidate,
  });
}

export function useUpdateOrderDetailsMutation(orderId: number) {
  const invalidate = useInvalidateOrders(orderId);
  return useMutation({
    mutationFn: (input: UpdateOrderDetailsInput) => updateOrderDetails(orderId, input),
    onSuccess: invalidate,
  });
}

export function useCancelOrderMutation(orderId: number) {
  const invalidate = useInvalidateOrders(orderId);
  return useMutation({
    mutationFn: (input: CancelOrderInput) => cancelOrder(orderId, input),
    onSuccess: invalidate,
  });
}

export function useSetPayoutStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: number; status: PayoutStatus }) =>
      setPayoutStatus(orderId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.orders }),
  });
}

export function useUpdateOrderRequestMutation(orderId: number) {
  const invalidate = useInvalidateOrders(orderId);
  return useMutation({
    mutationFn: (input: UpdateOrderRequestInput) => updateOrderRequest(orderId, input),
    onSuccess: invalidate,
  });
}

export function useReassignOrderMutation(orderId: number) {
  const invalidate = useInvalidateOrders(orderId);
  return useMutation({
    mutationFn: (input: ReassignOrderInput) => reassignOrder(orderId, input),
    onSuccess: invalidate,
  });
}

/** Whether a remake can be requested for an order, and the remake it already has. */
export function useRemakeInfoQuery(orderId: number) {
  return useQuery({
    queryKey: queryKeys.remakeInfo(orderId),
    queryFn: () => getRemakeInfo(orderId),
  });
}

/** Resolves with the new, free order. */
export function useRequestRemakeMutation(orderId: number) {
  const invalidate = useInvalidateOrders(orderId);
  return useMutation({
    mutationFn: (input: RemakeInput) => requestRemake(orderId, input),
    onSuccess: invalidate,
  });
}
