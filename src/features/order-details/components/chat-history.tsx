import { formatLongDate } from "@/lib/format";
import type { Message } from "@/types/message";
import type { OrderStatus } from "@/types/order";

import { ChatMessage } from "./chat-message";

interface ChatHistoryProps {
  /** Oldest first. */
  messages: Message[];
  status: OrderStatus;
}

interface MessageDay {
  date: string;
  messages: Message[];
}

/** Splits the history into days, keeping the order of the messages. */
function groupByDay(messages: Message[]): MessageDay[] {
  const days: MessageDay[] = [];
  for (const message of messages) {
    const date = formatLongDate(message.createdAt);
    const today = days.at(-1);
    if (today?.date === date) today.messages.push(message);
    else days.push({ date, messages: [message] });
  }
  return days;
}

function getEmptyText(status: OrderStatus, messageCount: number): string | null {
  if (status === "ASSIGNED") return "The order has not been started yet.";
  return messageCount === 0 ? "No message yet." : null;
}

/** The conversation between the labs about an order, grouped by day. */
export function ChatHistory({ messages, status }: ChatHistoryProps) {
  const emptyText = getEmptyText(status, messages.length);

  return (
    <div className="max-h-80 overflow-y-auto p-4 text-left">
      {emptyText && <p className="text-center font-bold text-heading-teal">{emptyText}</p>}
      {groupByDay(messages).map((day) => (
        <section key={day.date}>
          <h4 className="mb-4 text-sm font-bold text-heading-teal">{day.date}</h4>
          <ul>
            {day.messages.map((message) => (
              <ChatMessage key={message._id} message={message} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
