import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";

import { MyProfileForm } from "./my-profile-form";

export function MyProfilePage() {
  return (
    <PageCard>
      <PageHeading title="Update Your Profile" />
      <MyProfileForm />
    </PageCard>
  );
}
