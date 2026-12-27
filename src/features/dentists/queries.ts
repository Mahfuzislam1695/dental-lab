"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { createDentist, deleteDentist, getDentist, listDentists, updateDentist } from "./api";
import type { DentistInput } from "./schemas";

/** Dentists of the signed-in user's lab, or of `labId` for platform staff. */
export function useDentistsQuery(labId?: string) {
  return useQuery({
    queryKey: [...queryKeys.dentists, labId ?? "own"],
    queryFn: () => listDentists(labId),
  });
}

export function useDentistQuery(id: string) {
  return useQuery({ queryKey: queryKeys.dentist(id), queryFn: () => getDentist(id) });
}

export function useCreateDentistMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createDentist,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.dentists }),
  });
}

export function useUpdateDentistMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DentistInput) => updateDentist(id, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.dentists }),
        queryClient.invalidateQueries({ queryKey: queryKeys.orders }),
      ]),
  });
}

/** The list is read again when it is next shown; the deleted record itself is not refetched. */
export function useDeleteDentistMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteDentist,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.dentists, refetchType: "none" }),
  });
}
