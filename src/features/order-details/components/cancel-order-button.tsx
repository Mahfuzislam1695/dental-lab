"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { errorId, fieldA11y } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useCancelOrderMutation } from "@/features/orders/queries";
import { cancelOrderSchema, type CancelOrderInput } from "@/features/orders/schemas";

/**
 * Cancels an order after a reason is given. The order stays on record with the
 * status CANCELLED, and the payment is refunded.
 */
export function CancelOrderButton({ orderId }: { orderId: number }) {
  const [open, setOpen] = useState(false);
  const cancelOrder = useCancelOrderMutation(orderId);
  const { isPending } = cancelOrder;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CancelOrderInput>({
    resolver: zodResolver(cancelOrderSchema),
    defaultValues: { reason: "" },
  });
  const reasonError = errors.reason?.message;

  // Awaited instead of using the callbacks of `mutate`: a cancelled order no longer shows this
  // button, and callbacks of an unmounted component are not called.
  const confirmCancel = async (input: CancelOrderInput) => {
    try {
      const cancelled = await cancelOrder.mutateAsync(input);
      setOpen(false);
      toast.success(
        cancelled.paymentInfo.refundedAt
          ? "Order cancelled and payment refunded"
          : "Order cancelled"
      );
    } catch {
      toast.error("Couldn't cancel the order. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="rounded border border-destructive/50 px-4 py-1.5 text-sm font-medium text-destructive uppercase transition-colors hover:border-destructive hover:bg-destructive/5 focus-visible:outline-2 focus-visible:outline-destructive">
        Cancel Order
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel order #{orderId}?</DialogTitle>
          <DialogDescription>
            The payment is refunded in full and both labs are notified. The order stays on record as
            cancelled and cannot be reopened.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(confirmCancel)} noValidate>
          <label htmlFor="cancelReason" className="mb-1 block text-sm text-strong/60">
            Reason*
          </label>
          <Textarea rows={3} {...fieldA11y("cancelReason", reasonError)} {...register("reason")} />
          {reasonError && (
            <p
              id={errorId("cancelReason")}
              role="alert"
              className="mt-0.5 text-xs text-destructive"
            >
              {reasonError}
            </p>
          )}
          <DialogFooter className="mt-4">
            <DialogClose render={<Button type="button" variant="outline" disabled={isPending} />}>
              Keep order
            </DialogClose>
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending && <Spinner />}
              Cancel order
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
