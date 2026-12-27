"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import {
  createSpecification,
  deleteSpecification,
  getSpecification,
  listSpecifications,
  updateSpecification,
} from "./api";
import type { SpecificationInput } from "./schemas";

export function useSpecificationsQuery(labId: string) {
  return useQuery({ queryKey: queryKeys.specifications(labId), queryFn: listSpecifications });
}

export function useSpecificationQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.specification(id),
    queryFn: () => getSpecification(id),
  });
}

export function useCreateSpecificationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSpecification,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["specifications"] }),
  });
}

export function useUpdateSpecificationMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SpecificationInput) => updateSpecification(id, input),
    onSuccess: (specification) => {
      queryClient.setQueryData(queryKeys.specification(id), specification);
      return queryClient.invalidateQueries({ queryKey: ["specifications"] });
    },
  });
}

export function useDeleteSpecificationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSpecification,
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.specification(id) });
      return queryClient.invalidateQueries({ queryKey: ["specifications"] });
    },
  });
}
