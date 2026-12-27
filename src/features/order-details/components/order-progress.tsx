import { Check, MessageCircleQuestion } from "lucide-react";

import { isClientRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";
import type { UserRole } from "@/types/user";

const STEPS = ["Assigned", "In process", "Delivered", "Completed"] as const;

/** Position of each status on the track. A pending order is on hold while in process. */
const STEP_INDEX: Record<Exclude<OrderStatus, "CANCELLED">, number> = {
  ASSIGNED: 0,
  "IN PROCESS": 1,
  PENDING: 1,
  DELIVERED: 2,
  COMPLETED: 3,
};

/** What happens next, in the words of the lab that reads it. */
function getNextStep(status: OrderStatus, forClient: boolean): string {
  switch (status) {
    case "ASSIGNED":
      return forClient
        ? "Waiting for the service lab to start the work. You can still change the request."
        : "The order is waiting to be started.";
    case "IN PROCESS":
      return forClient
        ? "The service lab is working on it. Use the chat if you have a question."
        : "The work is in progress. It is handed over as delivered when it is sent.";
    case "PENDING":
      return forClient
        ? "On hold: the service lab has a question. Answer in the chat so the work can go on."
        : "On hold until the client lab answers the question in the chat.";
    case "DELIVERED":
      return forClient
        ? "The work has been delivered. Check it, then accept or decline it."
        : "Delivered. Waiting for the client lab to accept the work.";
    case "COMPLETED":
      return "The work was accepted. This order is finished.";
    case "CANCELLED":
      return "";
  }
}

interface OrderProgressProps {
  status: OrderStatus;
  role: UserRole;
}

/** Where the order stands on its way from assigned to completed, and what happens next. */
export function OrderProgress({ status, role }: OrderProgressProps) {
  const nextStep = getNextStep(status, isClientRole(role));

  // A cancelled order already says so in its notice; it has no way forward to show.
  if (status === "CANCELLED") return null;

  const current = STEP_INDEX[status];
  const finished = status === "COMPLETED";

  return (
    <section
      aria-label="Progress"
      className="mb-5 rounded-2xl border border-rule bg-linear-to-r from-pale-button to-surface p-5 text-left"
    >
      <ol className="grid grid-cols-4">
        {STEPS.map((step, index) => {
          const done = index < current || finished;
          const active = index === current && !finished;
          return (
            <li
              key={step}
              aria-current={active ? "step" : undefined}
              className="relative flex flex-col items-start gap-2"
            >
              {index > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-3.5 right-full left-[calc(-100%+2rem)] h-0.5",
                    index <= current ? "bg-brand-solid" : "bg-rule"
                  )}
                />
              )}
              <span
                className={cn(
                  "relative flex size-7 items-center justify-center rounded-full border-2 font-mono text-xs font-semibold",
                  done && "border-brand-solid bg-brand-solid text-white",
                  active && "border-wax bg-wax text-[#2a1a00] ring-4 ring-wax/25",
                  !done && !active && "border-rule bg-surface text-label"
                )}
              >
                {done ? <Check aria-hidden className="size-4" /> : index + 1}
              </span>
              <span
                className={cn(
                  "text-sm",
                  active ? "font-semibold text-ink" : done ? "text-ink-soft" : "text-label"
                )}
              >
                {step}
                {done && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 flex items-start gap-2 border-t border-rule pt-4 text-ink-soft">
        {status === "PENDING" && (
          <MessageCircleQuestion aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-600" />
        )}
        <span>
          <span className="font-semibold text-ink">Next: </span>
          {nextStep}
        </span>
      </p>
    </section>
  );
}
