"use client";

import { useState } from "react";

import { OverdueBadge, RushBadge } from "@/components/shared/order-flags";
import { useCurrentUser } from "@/features/auth/session-context";
import { isOverdue } from "@/features/orders/due-date";
import { PRIORITY_LABELS, SHIPPING_METHOD_LABELS } from "@/features/orders/labels";
import { formatDate, formatDateKey, formatDateTime, formatMoney } from "@/lib/format";
import { canSeePatient } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/order";

import { DetailCard } from "./detail-card";
import { DetailStack, type DetailItem } from "./detail-list";
import { FileList } from "./file-list";
import { LabSpecificationBox } from "./lab-specification-box";
import { ServiceList } from "./service-list";

function getDeliveryItems(order: Order, today: Date): DetailItem[] {
  const { shipping } = order;
  const items: DetailItem[] = [
    { label: "Ordered", value: formatDate(order.createdAt) },
    {
      label: "Due date",
      value: (
        <span className="flex flex-wrap items-center gap-2">
          {formatDateKey(order.dueDate)}
          {isOverdue(order, today) && <OverdueBadge />}
        </span>
      ),
    },
    {
      label: "Priority",
      value: order.priority === "rush" ? <RushBadge /> : PRIORITY_LABELS[order.priority],
    },
    { label: "Shipping", value: SHIPPING_METHOD_LABELS[shipping.method] },
  ];
  if (shipping.shippedAt) {
    items.push({ label: "Sent", value: formatDateTime(shipping.shippedAt) });
  }
  if (shipping.carrier) items.push({ label: "Carrier", value: shipping.carrier });
  if (shipping.trackingNumber) {
    items.push({ label: "Tracking number", value: shipping.trackingNumber });
  }
  return items;
}

function getPaymentItems({ paymentInfo }: Order): DetailItem[] {
  const money = (cents: number) => formatMoney(cents, paymentInfo.currency);
  const items: DetailItem[] = [];
  if (paymentInfo.rushFee > 0) {
    items.push(
      { label: "Subtotal", value: money(paymentInfo.subtotal) },
      { label: "Rush fee", value: money(paymentInfo.rushFee) }
    );
  }
  items.push(
    { label: "Paid", value: `${money(paymentInfo.amount)} on ${formatDate(paymentInfo.paidAt)}` },
    { label: "Card", value: `•••• ${paymentInfo.last4}` }
  );
  if (paymentInfo.refundedAt) {
    items.push({ label: "Refunded", value: formatDate(paymentInfo.refundedAt) });
  }
  return items;
}

/** Who the order is for, when it is due, its notes, lab specification, uploads and services. */
export function PrescriptionCard({ order }: { order: Order }) {
  const { userRole } = useCurrentUser();
  const { doctorName, patientFirstName, patientLastName } = order.prescriptionDetails;
  const showsPatient = canSeePatient(userRole);
  const [today] = useState(() => new Date());

  return (
    <div className="flex flex-col gap-4">
      <div className={cn("grid gap-4", showsPatient ? "md:grid-cols-3" : "md:grid-cols-2")}>
        <DetailCard title="Prescription details">
          {/* Service labs work from the order number; dentist and patient stay hidden. */}
          <DetailStack
            items={
              showsPatient
                ? [
                    { label: "Dentist", value: doctorName },
                    { label: "Patient", value: `${patientFirstName} ${patientLastName}`.trim() },
                  ]
                : [{ label: "Order Id", value: order.orderId }]
            }
          />
        </DetailCard>
        <DetailCard title="Delivery">
          <DetailStack items={getDeliveryItems(order, today)} />
        </DetailCard>
        {/* Service labs never see what the client lab paid. */}
        {showsPatient && (
          <DetailCard title="Payment">
            <DetailStack items={getPaymentItems(order)} />
          </DetailCard>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <DetailCard title="Comments/Notes">
          <p className="text-sm whitespace-pre-wrap text-ink-soft">
            {order.prescriptionComments || "None"}
          </p>
        </DetailCard>
        <DetailCard title="Lab Specification">
          <LabSpecificationBox title={order.labSpecification} description={order.labDescription} />
        </DetailCard>
      </div>
      <FileList files={order.files} />
      <ServiceList services={order.serviceDetails} />
    </div>
  );
}
