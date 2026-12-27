"use client";

import { useState } from "react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { UnderlineInput, UnderlineSelect } from "@/components/shared/underline-controls";
import { formatDateTime } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/roles";
import type { AuditLog } from "@/types/audit";

import { useAuditLogsQuery } from "../queries";

/** The area an action belongs to is the part of its name before the dot. */
const AREAS = [
  { value: "all", label: "All areas" },
  { value: "auth", label: "Sign-in and security" },
  { value: "user", label: "Employees" },
  { value: "lab", label: "Labs" },
  { value: "order", label: "Orders" },
  { value: "billing", label: "Billing" },
  { value: "plan", label: "Plans" },
  { value: "product", label: "Services" },
  { value: "settings", label: "Settings" },
] as const;

const column = createColumns<AuditLog>();

const columns = column.columns([
  column.accessor("createdAt", {
    header: "When",
    cell: ({ getValue }) => (
      <time dateTime={getValue()} className="whitespace-nowrap">
        {formatDateTime(getValue())}
      </time>
    ),
  }),
  column.accessor("actorName", {
    header: "Who",
    cell: ({ row }) => (
      <span>
        {row.original.actorName}
        {row.original.actorRole && (
          <span className="block text-xs text-label">{ROLE_LABELS[row.original.actorRole]}</span>
        )}
      </span>
    ),
  }),
  column.accessor("action", {
    header: "Action",
    cell: ({ getValue }) => <code className="text-xs">{getValue()}</code>,
  }),
  column.accessor("summary", { header: "What happened", enableSorting: false }),
]);

function matches(entry: AuditLog, search: string, area: string): boolean {
  const term = search.trim().toLowerCase();
  return (
    (area === "all" || entry.action.startsWith(`${area}.`)) &&
    (entry.actorName.toLowerCase().includes(term) ||
      entry.summary.toLowerCase().includes(term) ||
      entry.action.includes(term))
  );
}

/** The platform admin's record of sign-ins and administrative changes, newest first. */
export function AuditLogPage() {
  const [search, setSearch] = useState("");
  const [area, setArea] = useState<string>("all");
  const { data: entries, isPending, isError } = useAuditLogsQuery();

  return (
    <PageCard>
      <PageHeading title="Audit log" />
      <p className="mb-4 text-sm text-label">
        Sign-ins and administrative changes, newest first. Entries cannot be edited or deleted.
      </p>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <UnderlineInput
          type="search"
          aria-label="Search the audit log"
          placeholder="Search person or action"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-64 text-sm"
        />
        <UnderlineSelect
          aria-label="Filter by area"
          value={area}
          onChange={(event) => setArea(event.target.value)}
          className="w-56 text-sm"
        >
          {AREAS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </UnderlineSelect>
      </div>
      {isPending ? (
        <LoadingState label="Loading audit log" />
      ) : isError ? (
        <ErrorState />
      ) : (
        <DataTable
          label="Audit log"
          columns={columns}
          data={entries.filter((entry) => matches(entry, search, area))}
          emptyMessage="No entries found."
        />
      )}
    </PageCard>
  );
}
