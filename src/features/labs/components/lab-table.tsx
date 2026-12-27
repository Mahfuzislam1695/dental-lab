"use client";

import { Eye } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { InvitedBadge } from "@/components/shared/invited-badge";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { TableActionLink } from "@/components/shared/table-action";
import { ResendInvitationButton } from "@/features/auth/components/resend-invitation-button";
import type { UserRole } from "@/types/user";

import type { Lab } from "../api";

const LAB_KIND_LABELS: Partial<Record<UserRole, string>> = {
  admin: "Admin Lab",
  clientAdmin: "Client Lab",
  serviceAdmin: "Service Lab",
};

const column = createColumns<Lab>();

const columns = column.columns([
  column.accessor("firstName", { header: "Lab name" }),
  column.accessor((lab) => LAB_KIND_LABELS[lab.userRole] ?? "", {
    id: "labType",
    header: "Lab type",
  }),
  column.accessor("emailAddress", { header: "Email" }),
  column.accessor("labCapacity", { header: "Lab Capacity" }),
  column.accessor("availableCapacity", { header: "Available Capacity" }),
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
  return <DataTable label="Labs" columns={columns} data={labs} emptyMessage="No labs found." />;
}
