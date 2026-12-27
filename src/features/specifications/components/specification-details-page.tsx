"use client";

import { FileText } from "lucide-react";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { formatDate } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/roles";

import { useSpecificationQuery } from "../queries";
import { UpdateSpecificationForm } from "./update-specification-form";

/** Page of one specification: who wrote it and when, and the edit form. */
export function SpecificationDetailsPage({ specificationId }: { specificationId: string }) {
  const { data: specification, isPending, isError } = useSpecificationQuery(specificationId);

  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Manage Specification", href: "/lab-specification" },
        { label: "Details specification" },
      ]}
    >
      {isPending ? (
        <RecordCard>
          <LoadingState label="Loading specification" />
        </RecordCard>
      ) : isError ? (
        <RecordCard>
          <ErrorState
            title="Specification not found"
            description="This specification does not exist any more."
          />
        </RecordCard>
      ) : (
        <>
          <RecordHeader
            eyebrow="Lab specification"
            title={specification.title}
            icon={FileText}
            facts={[
              { label: "Written by", value: ROLE_LABELS[specification.userName] },
              { label: "Added", value: formatDate(specification.createdAt) },
            ]}
          />
          <RecordCard>
            <UpdateSpecificationForm key={specification._id} specification={specification} />
          </RecordCard>
        </>
      )}
    </RecordPage>
  );
}
