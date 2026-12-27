import { TriangleAlert } from "lucide-react";

import { formatLongDate } from "@/lib/format";
import type { Subscription } from "@/types/billing";

import { PAST_DUE_GRACE_DAYS } from "../limits";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Tells a lab that its renewal failed and until when it can still pay. */
export function PastDueNotice({ subscription }: { subscription: Subscription }) {
  if (subscription.status !== "past_due" || !subscription.pastDueSince) return null;

  const deadline = new Date(subscription.pastDueSince).getTime() + PAST_DUE_GRACE_DAYS * DAY_MS;

  return (
    <div
      role="alert"
      className="mt-4 flex items-start gap-3 rounded-xl border border-rush/40 bg-rush-bg px-4 py-3 text-left text-sm text-rush"
    >
      <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      <p>
        <span className="font-semibold">The last payment for your plan failed.</span> Save a working
        card below by {formatLongDate(deadline)}. After that day your lab moves to the free plan and
        its limits.
      </p>
    </div>
  );
}
