"use client";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";

import { useEmployeeQuery } from "../queries";
import { UpdateUserForm } from "./update-user-form";

export function UserDetailsPage({ userId }: { userId: string }) {
  const { data: user, isPending, isError } = useEmployeeQuery(userId);

  return (
    <PageCard>
      <PageHeading title="Manage User" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Manage users", href: "/users" },
          { label: "User Details" },
        ]}
      />
      {isPending ? (
        <LoadingState label="Loading user" />
      ) : isError ? (
        <ErrorState title="User not found" description="This user does not exist any more." />
      ) : (
        <UpdateUserForm key={user._id} user={user} />
      )}
    </PageCard>
  );
}
