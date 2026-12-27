"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/auth/session-context";
import { useRemakeInfoQuery } from "@/features/orders/queries";
import { canPlaceOrders, isPlatformRole } from "@/lib/roles";
import type { Order } from "@/types/order";

import { isOpenStatus } from "../status/order-status";
import { ChangeRequestDialog } from "./change-request-dialog";
import { ReassignDialog } from "./reassign-dialog";
import { RemakeDialog } from "./remake-dialog";

const actionClass =
  "h-9 rounded-lg border-input px-3 text-sm font-medium text-ink hover:border-brand-solid-fg hover:bg-pale-button";

type OpenDialog = "request" | "reassign" | "remake" | null;

/**
 * The workflow actions in an order's header that depend on role and status:
 * change the request, reassign to another lab, request a remake.
 */
export function OrderActions({ order }: { order: Order }) {
  const { userRole } = useCurrentUser();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { data: remakeInfo } = useRemakeInfoQuery(order.orderId);

  const canChangeRequest = canPlaceOrders(userRole) && order.status === "ASSIGNED";
  const canReassign = isPlatformRole(userRole) && isOpenStatus(order.status);
  const close = (open: boolean) => {
    if (!open) setDialog(null);
  };

  return (
    <>
      {canChangeRequest && (
        <Button
          variant="outline"
          size="sm"
          className={actionClass}
          onClick={() => setDialog("request")}
        >
          Change request
        </Button>
      )}
      {canReassign && (
        <Button
          variant="outline"
          size="sm"
          className={actionClass}
          onClick={() => setDialog("reassign")}
        >
          Reassign
        </Button>
      )}
      {remakeInfo?.canRequest && (
        <Button
          variant="outline"
          size="sm"
          className={actionClass}
          onClick={() => setDialog("remake")}
        >
          Request remake
        </Button>
      )}
      {canChangeRequest && (
        <ChangeRequestDialog
          // A fresh form after every change of the order.
          key={order.updatedAt}
          order={order}
          open={dialog === "request"}
          onOpenChange={close}
        />
      )}
      {canReassign && (
        <ReassignDialog order={order} open={dialog === "reassign"} onOpenChange={close} />
      )}
      {remakeInfo?.canRequest && (
        <RemakeDialog
          orderId={order.orderId}
          deadline={remakeInfo.deadline}
          open={dialog === "remake"}
          onOpenChange={close}
        />
      )}
    </>
  );
}
