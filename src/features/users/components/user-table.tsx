"use client";

import { Eye } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { InvitedBadge } from "@/components/shared/invited-badge";
import { PersonCell } from "@/components/shared/person-cell";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { TableActionLink } from "@/components/shared/table-action";
import { ResendInvitationButton } from "@/features/auth/components/resend-invitation-button";
import type { PublicUser, UserRole } from "@/types/user";

/** The list names employee roles more briefly than the forms do. */
const EMPLOYEE_ROLE_LABELS: Partial<Record<UserRole, string>> = {
  employee: "Employee",
  serviceEmployee: "Service Employee",
  clientEmployee: "Client Employee",
};

const column = createColumns<PublicUser>();

const columns = column.columns([
  column.accessor("firstName", {
    header: "User name",
    cell: ({ getValue }) => <PersonCell name={getValue()} />,
  }),
  column.accessor("userId", {
    header: "User Id",
    cell: ({ getValue }) => <span className="font-mono text-label">#{getValue()}</span>,
  }),
  column.accessor((user) => EMPLOYEE_ROLE_LABELS[user.userRole] ?? "", {
    id: "userRole",
    header: "User role",
  }),
  column.accessor("emailAddress", { header: "Email" }),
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
        <TableActionLink label="Details" href={`/users/${row.original._id}`}>
          <Eye />
        </TableActionLink>
        {row.original.invitationPending && <ResendInvitationButton userId={row.original._id} />}
      </span>
    ),
  }),
]);

export function UserTable({ users }: { users: PublicUser[] }) {
  return (
    <DataTable
      label="Users"
      columns={columns}
      data={users}
      emptyMessage="No users match your search or filter."
      getRowHref={(user) => `/users/${user._id}`}
    />
  );
}
