"use client";

import { useState } from "react";

import { AddLink } from "@/components/shared/add-link";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { UnderlineInput } from "@/components/shared/underline-controls";
import { useCurrentUser } from "@/features/auth/session-context";
import { getLabId } from "@/lib/roles";

import { filterSpecifications } from "../filter-specifications";
import { useSpecificationsQuery } from "../queries";
import { SpecificationTable } from "./specification-table";

/** "Manage Lab Specification": the specifications of the user's lab, searchable by title. */
export function SpecificationsPage() {
  const labId = getLabId(useCurrentUser());
  const [search, setSearch] = useState("");
  const { data: specifications, isPending, isError } = useSpecificationsQuery(labId);

  return (
    <PageCard>
      <PageHeading
        title="Manage Lab Specification"
        action={<AddLink href="/lab-specification/add">Add Lab specification</AddLink>}
      />
      <div className="mb-4">
        <UnderlineInput
          type="search"
          aria-label="Search Title"
          placeholder="Search Title"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-64 text-sm"
        />
      </div>
      {isPending ? (
        <LoadingState label="Loading specifications" />
      ) : isError ? (
        <ErrorState />
      ) : (
        <SpecificationTable specifications={filterSpecifications(specifications, search)} />
      )}
    </PageCard>
  );
}
