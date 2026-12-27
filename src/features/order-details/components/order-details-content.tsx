"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, Printer } from "lucide-react";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { RushBadge } from "@/components/shared/order-flags";
import { PageHeading } from "@/components/shared/page-heading";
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
import { OrderStatusChip } from "./order-status-chip";
import { PrescriptionCard } from "./prescription-card";
import { TeethDetailsView } from "./teeth-details-view";

const documentLinkClass =
  "inline-flex items-center gap-1.5 rounded border border-primary/50 px-2.5 py-1 text-sm font-medium text-primary transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-ring";

/** Header, details (or the edit form), history and activity of a loaded order. */
export function OrderDetailsContent({ order }: { order: Order }) {
  const { userRole } = useCurrentUser();
  const [editRequested, setEditRequested] = useState(false);

  // Service labs never edit, and a completed or cancelled order is final.
  const canEdit = canPlaceOrders(userRole) && isOpenStatus(order.status);
  const editing = editRequested && canEdit;

  return (
    <>
      <PageHeading title={`Order #${order.orderId} details`} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Order details" }]} />
        <div className="flex flex-wrap items-center gap-3">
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
              className="border-primary/50 text-primary uppercase hover:border-primary hover:bg-primary/5 hover:text-primary"
              onClick={() => setEditRequested((requested) => !requested)}
            >
              {editing ? "Details" : "Edit"}
            </Button>
          )}
          <OrderActions order={order} />
          {order.priority === "rush" && <RushBadge />}
          <OrderStatusChip status={order.status} />
        </div>
      </div>

      <OrderNotices order={order} role={userRole} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-2 lg:col-span-8">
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
        <div className="flex flex-col gap-8 lg:col-span-4">
          <HistoryPanel order={order} />
          <ActivityLog orderId={order.orderId} />
        </div>
      </div>
    </>
  );
}
