"use client";

import { toast } from "sonner";

import { Spinner } from "@/components/ui/spinner";

import { useSendVerificationEmailMutation } from "../queries";
import { useCurrentUser } from "../session-context";
import { DemoInbox } from "./demo-inbox";

/**
 * Reminds a user whose email address is not confirmed yet, and sends the
 * confirmation link again on request. Renders nothing for confirmed addresses.
 */
export function EmailVerificationBanner() {
  const user = useCurrentUser();
  const sendLink = useSendVerificationEmailMutation();

  if (user.emailVerified) return null;

  return (
    <aside
      aria-label="Email confirmation"
      className="mt-2 rounded-lg border border-rule bg-surface px-4 py-3 text-sm text-ink print:hidden"
    >
      <p>
        Please confirm your email address{" "}
        <span className="font-medium break-all">{user.emailAddress}</span>. Paid plans can only be
        bought with a confirmed address.{" "}
        <button
          type="button"
          disabled={sendLink.isPending}
          onClick={() =>
            sendLink.mutate(undefined, {
              onSuccess: () => toast.success("Confirmation link sent"),
              onError: () => toast.error("Couldn't send the link. Please try again."),
            })
          }
          className="inline-flex items-center gap-1 font-semibold text-brand-solid-fg underline-offset-2 hover:underline disabled:opacity-70"
        >
          {sendLink.isPending && <Spinner className="size-3.5" />}
          {sendLink.isSuccess ? "Send the link again" : "Send confirmation link"}
        </button>
      </p>
      {sendLink.data && (
        <DemoInbox mail={sendLink.data} linkLabel="Confirm my email address" className="mt-3" />
      )}
    </aside>
  );
}
