"use client";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";

import { useLabQuery } from "../queries";
import { LAB_TYPES, type LabType } from "../schemas";
import { UpdateLabForm } from "./update-lab-form";

const isLabType = (role: string): role is LabType =>
  (LAB_TYPES as readonly string[]).includes(role);

export function LabDetailsPage({ labId }: { labId: string }) {
  const { data: lab, isPending, isError } = useLabQuery(labId);

  return (
    <PageCard>
      <PageHeading title="Manage Lab" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Manage lab", href: "/lab" },
          { label: "Lab details" },
        ]}
      />
      {isPending ? (
        <LoadingState label="Loading lab" />
      ) : isError || !isLabType(lab.userRole) ? (
        <ErrorState title="Lab not found" description="This lab does not exist any more." />
      ) : (
        <UpdateLabForm key={lab._id} lab={{ ...lab, userRole: lab.userRole }} />
      )}
    </PageCard>
  );
}
