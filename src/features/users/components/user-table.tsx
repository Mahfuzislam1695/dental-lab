"use client";

import { Eye } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { TableActionLink } from "@/components/shared/table-action";
import type { PublicUser, UserRole } from "@/types/user";

/** The list names employee roles more briefly than the forms do. */
const EMPLOYEE_ROLE_LABELS: Partial<Record<UserRole, string>> = {
  employee: "Employee",
  serviceEmployee: "Service Employee",
  clientEmployee: "Client Employee",
};

const column = createColumns<PublicUser>();

const columns = column.columns([
  column.accessor("userId", { header: "User Id" }),
  column.accessor("firstName", { header: "User name" }),
  column.accessor((user) => EMPLOYEE_ROLE_LABELS[user.userRole] ?? "", {
    id: "userRole",
    header: "User role",
  }),
  column.accessor("emailAddress", { header: "Email" }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <AccountStatusBadge status={getValue()} />,
  }),
  column.display({
    id: "action",
    header: "Action",
    cell: ({ row }) => (
      <TableActionLink label="Details" href={`/users/${row.original._id}`}>
        <Eye />
      </TableActionLink>
    ),
  }),
]);

export function UserTable({ users }: { users: PublicUser[] }) {
  return <DataTable label="Users" columns={columns} data={users} emptyMessage="No users found." />;
}
