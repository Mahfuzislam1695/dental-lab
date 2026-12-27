"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { logout } from "./api";

/** Ends the session, drops every cached query and returns to the login page. */
export function useLogout(): () => void {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useCallback(() => {
    logout();
    queryClient.clear();
    router.replace("/login");
  }, [queryClient, router]);
}
