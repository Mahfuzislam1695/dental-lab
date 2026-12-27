"use client";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { ROLE_LABELS } from "@/lib/roles";

import { useEmployeeQuery } from "../queries";
import { UpdateUserForm } from "./update-user-form";

/** Page of one employee: key facts and the edit form. */
export function UserDetailsPage({ userId }: { userId: string }) {
  const { data: user, isPending, isError } = useEmployeeQuery(userId);

  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Manage users", href: "/users" },
        { label: "User Details" },
      ]}
    >
      {isPending ? (
        <RecordCard>
          <LoadingState label="Loading user" />
        </RecordCard>
      ) : isError ? (
        <RecordCard>
          <ErrorState title="User not found" description="This user does not exist any more." />
        </RecordCard>
      ) : (
        <>
          <RecordHeader
            eyebrow={`Employee #${user.userId}`}
            title={user.firstName}
            badge={<AccountStatusBadge status={user.status} />}
            facts={[
              { label: "Role", value: ROLE_LABELS[user.userRole] },
              { label: "Email", value: user.emailAddress },
              { label: "Phone", value: user.contactNumber },
              {
                label: "Sign-in",
                value: user.invitationPending
                  ? "Invitation not accepted yet"
                  : user.mfaEnabled
                    ? "Password and two-step code"
                    : "Password",
              },
            ]}
          />
          <RecordCard>
            <UpdateUserForm key={user._id} user={user} />
          </RecordCard>
        </>
      )}
    </RecordPage>
  );
}
