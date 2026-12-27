"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { createLab, deleteLab, getLab, listLabs, updateLab, updateOwnLab } from "./api";
import type { UpdateLabInput } from "./schemas";

export function useLabsQuery(options?: { enabled?: boolean }) {
  return useQuery({ queryKey: queryKeys.labs, queryFn: listLabs, ...options });
}

export function useLabQuery(id: string) {
  return useQuery({ queryKey: queryKeys.lab(id), queryFn: () => getLab(id) });
}

export function useCreateLabMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createLab,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.labs }),
  });
}

export function useUpdateLabMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateLabInput) => updateLab(id, input),
    onSuccess: (lab) => {
      queryClient.setQueryData(queryKeys.lab(id), lab);
      return queryClient.invalidateQueries({ queryKey: queryKeys.labs });
    },
  });
}

export function useUpdateOwnLabMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateOwnLab,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.profile }),
        queryClient.invalidateQueries({ queryKey: queryKeys.labs }),
      ]),
  });
}

export function useDeleteLabMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteLab,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.labs }),
  });
}
