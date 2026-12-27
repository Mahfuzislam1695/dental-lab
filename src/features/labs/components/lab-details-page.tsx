"use client";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { ROLE_LABELS } from "@/lib/roles";

import { useLabQuery } from "../queries";
import { LAB_TYPES, type LabType } from "../schemas";
import { UpdateLabForm } from "./update-lab-form";

const isLabType = (role: string): role is LabType =>
  (LAB_TYPES as readonly string[]).includes(role);

/** Page of one lab for the platform admin: key facts and the edit form. */
export function LabDetailsPage({ labId }: { labId: string }) {
  const { data: lab, isPending, isError } = useLabQuery(labId);

  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Manage lab", href: "/lab" },
        { label: "Lab details" },
      ]}
    >
      {isPending ? (
        <RecordCard>
          <LoadingState label="Loading lab" />
        </RecordCard>
      ) : isError || !isLabType(lab.userRole) ? (
        <RecordCard>
          <ErrorState title="Lab not found" description="This lab does not exist any more." />
        </RecordCard>
      ) : (
        <>
          <RecordHeader
            eyebrow={`${ROLE_LABELS[lab.userRole]} #${lab.userId}`}
            title={lab.firstName}
            badge={<AccountStatusBadge status={lab.status} />}
            facts={[
              { label: "Email", value: lab.emailAddress },
              { label: "Phone", value: lab.contactNumber },
              { label: "Location", value: [lab.city, lab.country].filter(Boolean).join(", ") },
              {
                label: "Capacity",
                value:
                  lab.userRole === "serviceAdmin" && lab.labCapacity !== undefined
                    ? `${lab.labCapacity} orders`
                    : "",
              },
              {
                label: "Sign-in",
                value: lab.invitationPending ? "Invitation not accepted yet" : "",
              },
            ]}
          />
          <RecordCard>
            <UpdateLabForm key={lab._id} lab={{ ...lab, userRole: lab.userRole }} />
          </RecordCard>
        </>
      )}
    </RecordPage>
  );
}
