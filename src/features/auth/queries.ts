"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import type { PublicUser } from "@/types/user";

import {
  getProfile,
  login,
  requestPasswordReset,
  resetDemoData,
  resetPassword,
  signup,
} from "./api";

/** The signed-in user's profile. Only call below `<AuthGate>`, where a session exists. */
export function useProfileQuery() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: getProfile,
    staleTime: 60_000,
  });
}

/** Drops whatever a previous session cached and stores the user who just signed in. */
function startSessionCache(queryClient: QueryClient, user: PublicUser): void {
  queryClient.clear();
  queryClient.setQueryData(queryKeys.profile, user);
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (user) => startSessionCache(queryClient, user),
  });
}

/** Registers a lab; the new account is signed in straight away. */
export function useSignupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signup,
    onSuccess: (user) => startSessionCache(queryClient, user),
  });
}

/** Resolves with the reset mail, or `null` when no account uses the address. */
export function useRequestPasswordResetMutation() {
  return useMutation({ mutationFn: requestPasswordReset });
}

export function useResetPasswordMutation() {
  return useMutation({ mutationFn: resetPassword });
}

/** Restores the demo data set. The session ends, so every cached query is dropped. */
export function useResetDemoDataMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetDemoData,
    // The database is reset before uploaded files are removed, so the cache is stale either way.
    onSettled: () => queryClient.clear(),
  });
}
