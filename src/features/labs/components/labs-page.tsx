"use client";

import { useState } from "react";

import { AddLink } from "@/components/shared/add-link";
import {
  describeAccounts,
  filterAccounts,
  ListToolbar,
  type AccountStatusFilter,
} from "@/components/shared/list-toolbar";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";

import { useLabsQuery } from "../queries";
import { LabTable } from "./lab-table";

/** "Manage Lab": every lab account, searchable and filterable by status. */
export function LabsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AccountStatusFilter>("all");
  const { data: labs, isPending, isError } = useLabsQuery();

  return (
    <PageCard>
      <PageHeading
        title="Manage Lab"
        description={labs && describeAccounts(labs, "lab")}
        action={<AddLink href="/lab/add">Add new lab</AddLink>}
      />
      <ListToolbar
        searchPlaceholder="Search Lab name"
        search={search}
        onSearchChange={setSearch}
        status={status}
        onStatusChange={setStatus}
      />
      {isPending ? (
        <LoadingState label="Loading labs" />
      ) : isError ? (
        <ErrorState />
      ) : (
        <LabTable labs={filterAccounts(labs, search, status)} />
      )}
    </PageCard>
  );
}
