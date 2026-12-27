import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";

import { AddUserForm } from "./add-user-form";

export function AddUserPage() {
  return (
    <PageCard>
      <PageHeading title="Manage User" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Manage users", href: "/users" },
          { label: "Add new user" },
        ]}
      />
      <AddUserForm />
    </PageCard>
  );
}
