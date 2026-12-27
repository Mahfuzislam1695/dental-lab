import { formatDateTime } from "@/lib/format";
import { getSenderLabel } from "@/lib/roles";
import type { OrderEvent } from "@/types/order-event";

interface EventText {
  summary: string;
  /** Extra detail shown under the summary, e.g. the tracking number. */
  note?: string;
}

function describeEvent({ type, fromStatus, toStatus, note }: OrderEvent): EventText {
  switch (type) {
    case "created":
      return { summary: "Order placed", note };
    case "status_changed":
      if (fromStatus && toStatus) {
        return { summary: `Status changed from ${fromStatus} to ${toStatus}` };
      }
      return { summary: toStatus ? `Status changed to ${toStatus}` : "Status changed" };
    case "details_updated":
      return { summary: "Order details updated" };
    case "shipped":
      return { summary: "Shipped", note };
    case "cancelled":
      return { summary: "Order cancelled", note };
    case "auto_completed":
      return { summary: "Completed automatically after the review period" };
    case "reassigned":
      return { summary: "Order moved to another service lab", note };
    case "remake_created":
      return { summary: "Free remake requested", note };
    case "payout_updated":
      return { summary: note ? `Payout marked as ${note}` : "Payout updated" };
  }
}

/** One entry of the activity timeline: what happened, which side did it, and when. */
export function ActivityItem({ event }: { event: OrderEvent }) {
  const { summary, note } = describeEvent(event);
  // People are named by their side only, never personally.
  const actor = event.actorRole ? getSenderLabel(event.actorRole) : "System";

  return (
    <li className="relative pb-4 pl-5 last:pb-0">
      <span
        aria-hidden
        className="absolute top-1.5 -left-[5.5px] size-2.5 rounded-full border-2 border-surface bg-azure"
      />
      <p className="font-medium wrap-anywhere text-ink-soft">{summary}</p>
      {note && <p className="wrap-anywhere text-ink-soft">{note}</p>}
      <p className="text-[13px] text-detail-label">
        {actor} <span aria-hidden>·</span>{" "}
        <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
      </p>
    </li>
  );
}
