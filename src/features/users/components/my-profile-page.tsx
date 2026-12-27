import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { SessionsSection } from "@/features/security/components/sessions-section";
import { TwoStepSection } from "@/features/security/components/two-step-section";

import { MyProfileForm } from "./my-profile-form";
import { NotificationPreferencesSection } from "./notification-preferences-section";

export function MyProfilePage() {
  return (
    <PageCard>
      <PageHeading title="Update Your Profile" />
      <MyProfileForm />
      <NotificationPreferencesSection />
      <TwoStepSection />
      <SessionsSection />
    </PageCard>
  );
}
