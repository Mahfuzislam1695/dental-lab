"use client";

import { Mail, Phone } from "lucide-react";

import { PageCard } from "@/components/shared/page-card";
import { RecordHeader } from "@/components/shared/record-page";
import { useCurrentUser } from "@/features/auth/session-context";
import { SessionsSection } from "@/features/security/components/sessions-section";
import { TwoStepSection } from "@/features/security/components/two-step-section";
import { ROLE_LABELS } from "@/lib/roles";

import { MyProfileForm } from "./my-profile-form";
import { NotificationPreferencesSection } from "./notification-preferences-section";

/** "My profile": the signed-in account's details, notifications and sign-in security. */
export function MyProfilePage() {
  const user = useCurrentUser();

  return (
    <div className="mt-4 flex flex-col gap-4">
      <RecordHeader
        eyebrow="Your profile"
        title={user.firstName}
        facts={[
          { label: "Role", value: ROLE_LABELS[user.userRole] },
          {
            label: "Email",
            value: (
              <span className="inline-flex items-center gap-1.5">
                <Mail aria-hidden className="size-3.5 shrink-0 text-label" />
                {user.emailAddress}
              </span>
            ),
          },
          {
            label: "Phone",
            value: user.contactNumber && (
              <span className="inline-flex items-center gap-1.5">
                <Phone aria-hidden className="size-3.5 shrink-0 text-label" />
                {user.contactNumber}
              </span>
            ),
          },
          { label: "Two-step sign-in", value: user.mfaEnabled ? "On" : "Off" },
        ]}
      />
      <PageCard className="mt-0 min-h-0 md:[&_form>div]:w-full">
        <MyProfileForm />
      </PageCard>
      <NotificationPreferencesSection />
      <TwoStepSection />
      <SessionsSection />
    </div>
  );
}
