"use client";

import { Eye } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { InvitedBadge } from "@/components/shared/invited-badge";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { PersonCell } from "@/components/shared/person-cell";
import { TableActionLink } from "@/components/shared/table-action";
import { ResendInvitationButton } from "@/features/auth/components/resend-invitation-button";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/user";

import type { Lab } from "../api";

const LAB_KIND_LABELS: Partial<Record<UserRole, string>> = {
  admin: "Admin Lab",
  clientAdmin: "Client Lab",
  serviceAdmin: "Service Lab",
};

/** Free capacity as a number with a small bar: green while there is room, red when full. */
function CapacityMeter({ available, total }: { available?: number; total?: number }) {
  // Labs that take no orders have no capacity.
  if (available === undefined || !total) return <>{available}</>;
  const share = Math.min(1, Math.max(0, available / total));
  return (
    <span className="flex items-center gap-2">
      <span className="w-6 text-right tabular-nums">{available}</span>
      <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-tile">
        <span
          className={cn(
            "block h-full rounded-full",
            share === 0 ? "bg-rose-500" : share < 0.25 ? "bg-amber-500" : "bg-emerald-500"
          )}
          style={{ width: `${Math.max(share * 100, 6)}%` }}
        />
      </span>
    </span>
  );
}

const column = createColumns<Lab>();

const columns = column.columns([
  column.accessor("firstName", {
    header: "Lab name",
    cell: ({ getValue }) => <PersonCell name={getValue()} />,
  }),
  column.accessor((lab) => LAB_KIND_LABELS[lab.userRole] ?? "", {
    id: "labType",
    header: "Lab type",
  }),
  column.accessor("emailAddress", { header: "Email" }),
  column.accessor("labCapacity", { header: "Capacity" }),
  column.accessor("availableCapacity", {
    header: "Free capacity",
    cell: ({ getValue, row }) => (
      <CapacityMeter available={getValue()} total={row.original.labCapacity} />
    ),
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue, row }) => (
      <span className="inline-flex items-center">
        <AccountStatusBadge status={getValue()} />
        {row.original.invitationPending && <InvitedBadge />}
      </span>
    ),
  }),
  column.display({
    id: "action",
    header: "Action",
    cell: ({ row }) => (
      <span className="inline-flex items-center gap-1">
        <TableActionLink label="details" href={`/lab/${row.original._id}`}>
          <Eye />
        </TableActionLink>
        {row.original.invitationPending && <ResendInvitationButton userId={row.original._id} />}
      </span>
    ),
  }),
]);

export function LabTable({ labs }: { labs: Lab[] }) {
  return (
    <DataTable
      label="Labs"
      columns={columns}
      data={labs}
      emptyMessage="No labs match your search or filter."
      getRowHref={(lab) => `/lab/${lab._id}`}
    />
  );
}
