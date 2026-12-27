"use client";

import { useMutation } from "@tanstack/react-query";

import { subscribeNewsletter, unsubscribeNewsletter } from "@/features/auth/api";

/** Adds an email address to the newsletter list. */
export function useSubscribeNewsletterMutation() {
  return useMutation({ mutationFn: subscribeNewsletter });
}

/** Takes an email address off the newsletter list. */
export function useUnsubscribeNewsletterMutation() {
  return useMutation({ mutationFn: unsubscribeNewsletter });
}
