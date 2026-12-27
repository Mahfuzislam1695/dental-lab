"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { createProduct, getProduct, listProducts, updateProduct } from "./api";
import type { ProductInput } from "./schemas";

export function useProductsQuery() {
  return useQuery({ queryKey: queryKeys.products, queryFn: listProducts });
}

export function useProductQuery(id: string) {
  return useQuery({ queryKey: queryKeys.product(id), queryFn: () => getProduct(id) });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.products }),
  });
}

export function useUpdateProductMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) => updateProduct(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.products }),
  });
}
