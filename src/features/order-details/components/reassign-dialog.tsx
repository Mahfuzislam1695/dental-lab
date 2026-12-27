"use client";

import { useState } from "react";
import { toast } from "sonner";

import { UnderlineSelect } from "@/components/shared/underline-controls";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useLabsQuery } from "@/features/labs/queries";
import { useReassignOrderMutation } from "@/features/orders/queries";
import { isApiError } from "@/lib/api-error";
import type { Order } from "@/types/order";

interface ReassignDialogProps {
  order: Order;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Lets platform staff move an open order to another service lab that has room. */
export function ReassignDialog({ order, open, onOpenChange }: ReassignDialogProps) {
  const { data: labs = [], isPending: loadingLabs } = useLabsQuery({ enabled: open });
  const reassign = useReassignOrderMutation(order.orderId);
  const [serviceLabId, setServiceLabId] = useState("");
  const current = labs.find((lab) => lab._id === order.serviceId);
  const candidates = labs.filter(
    (lab) =>
      lab.userRole === "serviceAdmin" && lab.status === "ACTIVE" && lab._id !== order.serviceId
  );

  const confirm = () => {
    reassign.mutate(
      { serviceLabId },
      {
        onSuccess: () => {
          toast.success("Order reassigned");
          setServiceLabId("");
          onOpenChange(false);
        },
        onError: (error) =>
          toast.error(
            isApiError(error, "NO_CAPACITY")
              ? "This lab has no free capacity at the moment."
              : isApiError(error, "INVALID_TRANSITION")
                ? "This order is finished and can no longer be reassigned."
                : "Couldn't reassign the order"
          ),
      }
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!reassign.isPending) onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reassign order #{order.orderId}</DialogTitle>
          <DialogDescription>
            {current ? `The order is with ${current.firstName}. ` : ""}
            The new lab starts from the beginning: the order goes back to ASSIGNED and both labs are
            notified. The client lab is not told which lab does the work.
          </DialogDescription>
        </DialogHeader>
        <div className="text-left">
          <label htmlFor="reassignLab" className="mb-1 block text-sm text-strong/60">
            New service lab*
          </label>
          <UnderlineSelect
            id="reassignLab"
            value={serviceLabId}
            disabled={loadingLabs}
            onChange={(event) => setServiceLabId(event.target.value)}
          >
            <option value="">{loadingLabs ? "Loading labs…" : "Choose a lab"}</option>
            {candidates.map((lab) => (
              <option key={lab._id} value={lab._id} disabled={(lab.availableCapacity ?? 0) < 1}>
                {lab.firstName} ({lab.availableCapacity ?? 0} free)
              </option>
            ))}
          </UnderlineSelect>
          {!loadingLabs && candidates.length === 0 && (
            <p className="mt-2 text-sm text-detail-label">There is no other active service lab.</p>
          )}
        </div>
        <DialogFooter>
          <DialogClose
            render={<Button type="button" variant="outline" disabled={reassign.isPending} />}
          >
            Close
          </DialogClose>
          <Button
            type="button"
            disabled={serviceLabId === "" || reassign.isPending}
            onClick={confirm}
          >
            {reassign.isPending && <Spinner />}
            Reassign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
