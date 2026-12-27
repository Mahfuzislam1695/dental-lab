"use client";

import { toast } from "sonner";

import { ProfileSection } from "@/components/shared/profile-section";
import { SolidButton } from "@/components/shared/solid-button";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { formatDateTime } from "@/lib/format";

import { describeDevice } from "../describe-device";
import {
  useRevokeOtherSessionsMutation,
  useRevokeSessionMutation,
  useSessionsQuery,
} from "../queries";

/** Where the user is signed in, with a way to sign the other browsers out. */
export function SessionsSection() {
  const { data: sessions, isPending, isError } = useSessionsQuery();
  const revokeSession = useRevokeSessionMutation();
  const revokeOthers = useRevokeOtherSessionsMutation();

  return (
    <ProfileSection
      title="Active sessions"
      description="Every browser you are signed in with. Sign out the ones you do not recognise, then change your password."
    >
      {isPending ? (
        <LoadingState label="Loading sessions" />
      ) : isError ? (
        <ErrorState />
      ) : (
        <>
          <ul className="divide-y divide-rule rounded-lg border border-rule">
            {sessions.map((session) => (
              <li key={session.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">
                    {describeDevice(session.userAgent)}
                    {session.current && (
                      <span className="ml-2 rounded-2xl bg-active-bg px-2 py-0.5 text-xs text-active">
                        This browser
                      </span>
                    )}
                  </p>
                  <p className="text-label">
                    Signed in {formatDateTime(session.createdAt)} · ends{" "}
                    {formatDateTime(session.expiresAt)}
                  </p>
                </div>
                {!session.current && (
                  <button
                    type="button"
                    disabled={revokeSession.isPending}
                    onClick={() =>
                      revokeSession.mutate(session.id, {
                        onSuccess: () => toast.success("Session signed out"),
                        onError: () => toast.error("Couldn't sign the session out"),
                      })
                    }
                    className="font-semibold text-destructive underline-offset-2 hover:underline disabled:opacity-70"
                  >
                    Sign out
                  </button>
                )}
              </li>
            ))}
          </ul>
          {sessions.length > 1 && (
            <SolidButton
              variant="outline"
              className="mt-4"
              loading={revokeOthers.isPending}
              onClick={() =>
                revokeOthers.mutate(undefined, {
                  onSuccess: () => toast.success("All other sessions signed out"),
                  onError: () => toast.error("Couldn't sign the other sessions out"),
                })
              }
            >
              Sign out everywhere else
            </SolidButton>
          )}
        </>
      )}
    </ProfileSection>
  );
}
