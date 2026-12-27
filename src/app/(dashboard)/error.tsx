"use client";

import { useEffect } from "react";

import { PageCard } from "@/components/shared/page-card";
import { SolidButton } from "@/components/shared/solid-button";
import { ErrorState } from "@/components/shared/states";
import { reportError } from "@/lib/report-error";

/** Shown inside the app shell when a signed-in page fails to render. */
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    reportError(error, "dashboard-boundary");
  }, [error]);

  return (
    <PageCard>
      <ErrorState
        title="This page could not be shown"
        description="Something went wrong while rendering it. Your data is safe; try again."
      />
      <div className="flex justify-center pb-6">
        <SolidButton onClick={retry}>Try again</SolidButton>
      </div>
    </PageCard>
  );
}
