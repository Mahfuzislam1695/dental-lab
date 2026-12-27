"use client";

import { useSettingsQuery } from "@/features/settings/queries";
import { formatDateTime, formatMoney } from "@/lib/format";
import { isServiceRole } from "@/lib/roles";
import type { Order } from "@/types/order";
import type { UserRole } from "@/types/user";

import { getAutoCompleteAt } from "../status/order-status";

const noticeClass = "mb-4 rounded-lg border px-4 py-3 text-left text-sm";

/** Banners above an order: why it was cancelled, or when a delivery completes on its own. */
export function OrderNotices({ order, role }: { order: Order; role: UserRole }) {
  const { data: settings } = useSettingsQuery();

  if (order.status === "CANCELLED") {
    const { paymentInfo } = order;
    return (
      <div role="status" className={`${noticeClass} border-destructive/40 bg-destructive/5`}>
        <p className="font-semibold">
          This order was cancelled
          {order.cancelledAt && ` on ${formatDateTime(order.cancelledAt)}`}.
        </p>
        {order.cancelReason && <p className="mt-1">Reason: {order.cancelReason}</p>}
        {/* Service labs never see payments. */}
        {!isServiceRole(role) && paymentInfo.refundedAt && (
          <p className="mt-1">
            {formatMoney(paymentInfo.amount, paymentInfo.currency)} was refunded to the card ending
            in {paymentInfo.last4} (refund {paymentInfo.refundId}).
          </p>
        )}
      </div>
    );
  }

  if (order.status === "DELIVERED" && order.deliveredAt && settings) {
    const completesAt = getAutoCompleteAt(order.deliveredAt, settings.autoCompleteHours);
    return (
      <p role="status" className={`${noticeClass} border-azure-line bg-pale-button`}>
        Delivered on {formatDateTime(order.deliveredAt)}. The order completes automatically on{" "}
        <strong>{formatDateTime(completesAt)}</strong> unless the client lab accepts or declines it
        before then.
      </p>
    );
  }

  return null;
}
