import { UserRoundPlus } from "lucide-react";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";

import { AddUserForm } from "./add-user-form";

/** "Add new user" screen. */
export function AddUserPage() {
  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Manage users", href: "/users" },
        { label: "Add new user" },
      ]}
    >
      <RecordHeader
        eyebrow="Employees"
        title="Add new user"
        description="The new employee gets an invitation and chooses their own password."
        icon={UserRoundPlus}
      />
      <RecordCard>
        <AddUserForm />
      </RecordCard>
    </RecordPage>
  );
}
