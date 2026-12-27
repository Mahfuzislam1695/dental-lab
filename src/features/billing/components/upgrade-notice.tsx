"use client";

import Link from "next/link";
import { Lock } from "lucide-react";

import { solidButtonClass } from "@/components/shared/solid-button";
import { CAPABILITY_LABELS } from "@/config/plans";
import { useCurrentUser } from "@/features/auth/session-context";
import { hasAccess } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { PlanCapability } from "@/types/billing";

import { usePlansQuery } from "../queries";

interface UpgradeNoticeProps {
  capability: PlanCapability;
  /** Smaller, for use inside a dialog or beside other content. */
  compact?: boolean;
}

/**
 * Stands where a feature would be when the lab's plan does not include it:
 * says which plans do, and sends the lab's admin to Billing.
 */
export function UpgradeNotice({ capability, compact = false }: UpgradeNoticeProps) {
  const { userRole } = useCurrentUser();
  const { data: plans = [] } = usePlansQuery();
  const canUpgrade = hasAccess(userRole, "labAdmin");
  const offering = plans
    .filter((plan) => plan.capabilities.includes(capability))
    .map((plan) => plan.name);

  return (
    <div
      role="note"
      className={cn(
        "flex flex-col items-center rounded-xl border border-rule bg-tile text-center",
        compact ? "gap-2 p-4" : "gap-3 px-6 py-12"
      )}
    >
      <Lock aria-hidden className={cn("text-brand-solid-fg", compact ? "size-6" : "size-10")} />
      <p className={cn("font-semibold text-ink", !compact && "text-lg")}>
        {CAPABILITY_LABELS[capability]} is not part of your plan
      </p>
      <p className="max-w-md text-sm text-label">
        {offering.length > 0
          ? `It is included in ${offering.join(" and ")}.`
          : "No plan includes it at the moment."}{" "}
        {canUpgrade
          ? "You can change your plan at any time."
          : "Ask the admin of your lab to upgrade the plan."}
      </p>
      {canUpgrade && offering.length > 0 && (
        <Link href="/billing" className={cn(solidButtonClass(), "max-md:mt-0")}>
          See plans
        </Link>
      )}
    </div>
  );
}
