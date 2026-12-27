"use client";

import { useState } from "react";
import { BadgeCheck, LogIn } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCurrentUser } from "@/features/auth/session-context";
import { useUpdateOrderStatusMutation } from "@/features/orders/queries";
import type { UpdateOrderStatusInput } from "@/features/orders/schemas";
import { isApiError } from "@/lib/api-error";
import type { Message } from "@/types/message";
import type { Order, OrderStatus } from "@/types/order";

import { getStatusTools } from "../status/order-status";
import { CancelOrderButton } from "./cancel-order-button";
import { ShippingDialog } from "./shipping-dialog";
import { StatusSelect } from "./status-select";

interface StatusToolsProps {
  order: Order;
  /** Chat history of the order, oldest first. */
  messages: Message[];
}

/** The status changes the signed-in role may make to an order right now. */
export function StatusTools({ order, messages }: StatusToolsProps) {
  const { userRole } = useCurrentUser();
  const updateStatus = useUpdateOrderStatusMutation(order.orderId);
  const { isPending } = updateStatus;
  const [askShipping, setAskShipping] = useState(false);
  const tools = getStatusTools({ status: order.status, messages, role: userRole });

  const applyStatus = (input: UpdateOrderStatusInput) => {
    updateStatus.mutate(input, {
      onSuccess: () => {
        setAskShipping(false);
        toast.success("Status changed");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "INVALID_TRANSITION")
            ? "This status change is no longer allowed. The order was updated in the meantime."
            : "Couldn't change status"
        ),
    });
  };

  const changeStatus = (status: OrderStatus) => {
    // A courier delivery needs its carrier and tracking number first.
    if (status === "DELIVERED" && order.shipping.method === "courier") {
      setAskShipping(true);
      return;
    }
    applyStatus({ status });
  };

  const { quickAction } = tools;
  const QuickIcon = quickAction?.label === "Start" ? LogIn : BadgeCheck;

  return (
    <section className="flex flex-col items-center gap-4">
      <div>
        <h3 className="text-center text-sm font-bold text-heading-teal">{tools.title}</h3>
        {tools.notice && (
          <p className="mt-2 text-center font-bold text-warn-text">{tools.notice}</p>
        )}
      </div>
      {quickAction && (
        <Button
          className="uppercase"
          disabled={isPending}
          onClick={() => changeStatus(quickAction.status)}
        >
          {isPending ? <Spinner /> : <QuickIcon aria-hidden />}
          {quickAction.label}
        </Button>
      )}
      {tools.options.length > 0 && (
        <StatusSelect
          // A fresh select after every change of the order.
          key={order.updatedAt}
          options={tools.options}
          currentStatus={tools.showsCurrentStatus ? order.status : undefined}
          pending={isPending}
          onUpdate={changeStatus}
        />
      )}
      {tools.canCancel && (
        <div className="mt-4">
          <CancelOrderButton orderId={order.orderId} />
        </div>
      )}
      <ShippingDialog
        open={askShipping}
        pending={isPending}
        onOpenChange={setAskShipping}
        onSubmit={(shipping) => applyStatus({ status: "DELIVERED", ...shipping })}
      />
    </section>
  );
}
