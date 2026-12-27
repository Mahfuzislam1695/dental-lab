"use client";

import { useState } from "react";

import { AddLink } from "@/components/shared/add-link";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { countLabel } from "@/components/shared/count-label";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { SearchInput } from "@/components/shared/search-input";
import type { Dentist } from "@/types/dentist";

import { useDentistsQuery } from "../queries";
import { DentistTable } from "./dentist-table";

/** Dentists whose name or clinic contains the search text, ignoring case. */
function filterDentists(dentists: Dentist[], search: string): Dentist[] {
  const term = search.trim().toLowerCase();
  return dentists.filter(
    (dentist) =>
      dentist.name.toLowerCase().includes(term) || dentist.clinicName.toLowerCase().includes(term)
  );
}

/** "Dentists": the dentists of the user's lab, searchable by name or clinic. */
export function DentistsPage() {
  const [search, setSearch] = useState("");
  const { data: dentists, isPending, isError } = useDentistsQuery();

  return (
    <PageCard>
      <PageHeading
        title="Dentists"
        description={
          dentists &&
          countLabel(dentists.length, "dentist", filterDentists(dentists, search).length)
        }
        action={<AddLink href="/dentists/add">Add dentist</AddLink>}
      />
      <div className="mb-4">
        <SearchInput label="Search name or clinic" value={search} onValueChange={setSearch} />
      </div>
      {isPending ? (
        <LoadingState label="Loading dentists" />
      ) : isError ? (
        <ErrorState />
      ) : dentists.length === 0 ? (
        <EmptyState
          title="No dentists yet"
          description="Add a dentist to choose them when placing an order."
        />
      ) : (
        <DentistTable dentists={filterDentists(dentists, search)} />
      )}
    </PageCard>
  );
}
