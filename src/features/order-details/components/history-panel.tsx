"use client";

import { ErrorState, LoadingState } from "@/components/shared/states";
import type { Order } from "@/types/order";

import { useMessagesQuery } from "../queries";
import { canSendMessages } from "../status/order-status";
import { ChatHistory } from "./chat-history";
import { DetailCard } from "./detail-card";
import { MessageBox } from "./message-box";
import { StatusTools } from "./status-tools";

/** The conversation about an order and the tools that move it between statuses. */
export function HistoryPanel({ order }: { order: Order }) {
  const { data: messages, isPending, isError } = useMessagesQuery(order.orderId);

  if (isPending) return <LoadingState label="Loading messages" />;
  if (isError) {
    return <ErrorState description="The messages could not be loaded. Please try again." />;
  }

  return (
    <aside aria-label="Order history" className="flex flex-col gap-8">
      <DetailCard>
        <ChatHistory messages={messages} status={order.status} />
        {canSendMessages(order.status) && (
          <div className="px-4 py-2">
            <MessageBox orderId={order.orderId} />
          </div>
        )}
      </DetailCard>
      <DetailCard>
        <StatusTools order={order} messages={messages} />
      </DetailCard>
    </aside>
  );
}
