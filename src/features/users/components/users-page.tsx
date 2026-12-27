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
import { useCurrentUser } from "@/features/auth/session-context";

import { useEmployeesQuery } from "../queries";
import { UserTable } from "./user-table";

/** "Manage Employee": the signed-in admin's employees, searchable and filterable by status. */
export function UsersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AccountStatusFilter>("all");
  const { _id: adminId } = useCurrentUser();
  const { data: users, isPending, isError } = useEmployeesQuery(adminId);

  return (
    <PageCard>
      <PageHeading
        title="Manage users"
        description={users && describeAccounts(users, "user")}
        action={<AddLink href="/users/add">Add new user</AddLink>}
      />
      <ListToolbar
        searchPlaceholder="Search ID or user name"
        search={search}
        onSearchChange={setSearch}
        status={status}
        onStatusChange={setStatus}
      />
      {isPending ? (
        <LoadingState label="Loading users" />
      ) : isError ? (
        <ErrorState />
      ) : (
        <UserTable users={filterAccounts(users, search, status)} />
      )}
    </PageCard>
  );
}
