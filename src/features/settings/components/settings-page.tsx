"use client";

import { PageHeading } from "@/components/shared/page-heading";
import { RecordCard } from "@/components/shared/record-page";
import { ErrorState, LoadingState } from "@/components/shared/states";

import { useSettingsQuery } from "../queries";
import { SettingsForm } from "./settings-form";

/** "Settings": the platform-wide rules, edited by the platform admin. */
export function SettingsPage() {
  const { data: settings, isPending, isError } = useSettingsQuery();

  return (
    <div className="mt-4 flex flex-col gap-4 [&>div:first-child]:mb-0">
      <PageHeading
        title="Settings"
        description="Rules that apply to every lab and every order on the platform."
      />
      <RecordCard wide={false}>
        {isPending ? (
          <LoadingState label="Loading settings" />
        ) : isError ? (
          <ErrorState />
        ) : (
          <SettingsForm settings={settings} />
        )}
      </RecordCard>
    </div>
  );
}
