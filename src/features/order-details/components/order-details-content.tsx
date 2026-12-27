"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, Printer } from "lucide-react";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { RushBadge } from "@/components/shared/order-flags";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/auth/session-context";
import { canPlaceOrders, canSeePatient } from "@/lib/roles";
import type { Order } from "@/types/order";

import { isOpenStatus } from "../status/order-status";
import { ActivityLog } from "./activity-log";
import { HistoryPanel } from "./history-panel";
import { OrderActions } from "./order-actions";
import { OrderEditForm } from "./order-edit-form";
import { OrderNotices } from "./order-notices";
import { OrderProgress } from "./order-progress";
import { OrderStatusChip } from "./order-status-chip";
import { PrescriptionCard } from "./prescription-card";
import { TeethDetailsView } from "./teeth-details-view";

const documentLinkClass =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-surface px-3 text-sm font-medium text-ink transition-colors hover:border-brand-solid-fg hover:bg-pale-button focus-visible:outline-2 focus-visible:outline-ring";

/** Header, details (or the edit form), history and activity of a loaded order. */
export function OrderDetailsContent({ order }: { order: Order }) {
  const { userRole } = useCurrentUser();
  const [editRequested, setEditRequested] = useState(false);

  // Service labs never edit, and a completed or cancelled order is final.
  const canEdit = canPlaceOrders(userRole) && isOpenStatus(order.status);
  const editing = editRequested && canEdit;

  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Order details" }]} />
      <div className="mt-2 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            Order <span className="font-mono text-2xl font-medium">#{order.orderId}</span>
            <span className="sr-only"> details</span>
          </h1>
          <OrderStatusChip status={order.status} />
          {order.priority === "rush" && <RushBadge />}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/order/${order.orderId}/print`} className={documentLinkClass}>
            <Printer aria-hidden className="size-4" />
            Work ticket
          </Link>
          {/* The invoice shows what the client lab paid, which service labs never see. */}
          {canSeePatient(userRole) && (
            <Link href={`/order/${order.orderId}/invoice`} className={documentLinkClass}>
              <FileText aria-hidden className="size-4" />
              Invoice
            </Link>
          )}
          {canEdit && (
            <Button
              variant="outline"
              size="sm"
              className="h-9 rounded-lg border-input px-3 text-sm font-medium text-ink hover:border-brand-solid-fg hover:bg-pale-button"
              onClick={() => setEditRequested((requested) => !requested)}
            >
              {editing ? "Details" : "Edit"}
            </Button>
          )}
          <OrderActions order={order} />
        </div>
      </div>

      <OrderProgress status={order.status} role={userRole} />
      <OrderNotices order={order} role={userRole} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          {editing ? (
            <OrderEditForm order={order} />
          ) : (
            <>
              <PrescriptionCard order={order} />
              <TeethDetailsView
                serviceDetails={order.serviceDetails}
                crownAndBridged={order.crownAndBridged}
                dentalImplant={order.dentalImplant}
              />
            </>
          )}
        </div>
        <div className="flex flex-col gap-4 lg:col-span-4">
          <HistoryPanel order={order} />
          <ActivityLog orderId={order.orderId} />
        </div>
      </div>
    </>
  );
}
