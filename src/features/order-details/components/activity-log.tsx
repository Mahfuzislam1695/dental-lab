"use client";

import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { useOrderEventsQuery } from "@/features/orders/queries";

import { ActivityItem } from "./activity-item";
import { DetailCard } from "./detail-card";

/** Everything that happened to an order, oldest first. */
export function ActivityLog({ orderId }: { orderId: number }) {
  const { data: events, isPending, isError } = useOrderEventsQuery(orderId);

  return (
    <DetailCard title="Activity">
      {isPending ? (
        <LoadingState label="Loading activity" />
      ) : isError ? (
        <ErrorState description="The activity could not be loaded. Please try again." />
      ) : events.length === 0 ? (
        <EmptyState title="No activity yet" />
      ) : (
        <ol className="ml-1.5 border-l border-card-line">
          {events.map((event) => (
            <ActivityItem key={event._id} event={event} />
          ))}
        </ol>
      )}
    </DetailCard>
  );
}
