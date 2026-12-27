"use client";

import { useMutation } from "@tanstack/react-query";

import { subscribeNewsletter } from "@/features/auth/api";

/** Adds an email address to the newsletter list. */
export function useSubscribeNewsletterMutation() {
  return useMutation({ mutationFn: subscribeNewsletter });
}
