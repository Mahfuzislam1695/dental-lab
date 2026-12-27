"use client";

import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";

import { useSettingsQuery } from "../queries";
import { SettingsForm } from "./settings-form";

/** "Settings": the platform-wide rules, edited by the platform admin. */
export function SettingsPage() {
  const { data: settings, isPending, isError } = useSettingsQuery();

  return (
    <PageCard>
      <PageHeading title="Settings" />
      {isPending ? (
        <LoadingState label="Loading settings" />
      ) : isError ? (
        <ErrorState />
      ) : (
        <SettingsForm settings={settings} />
      )}
    </PageCard>
  );
}
