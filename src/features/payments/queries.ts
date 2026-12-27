"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { getSavedCard } from "./api";

export function useSavedCardQuery() {
  return useQuery({ queryKey: queryKeys.savedCard, queryFn: getSavedCard });
}
