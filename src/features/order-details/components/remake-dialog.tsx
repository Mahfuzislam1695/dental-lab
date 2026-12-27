"use client";

import { useRouter } from "next/navigation";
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
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useRequestRemakeMutation } from "@/features/orders/queries";
import { remakeSchema, type RemakeInput } from "@/features/orders/schemas";
import { isApiError } from "@/lib/api-error";
import { formatLongDate } from "@/lib/format";

interface RemakeDialogProps {
  orderId: number;
  /** Until when a remake can be requested. */
  deadline: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Orders a free remake of completed work that turned out faulty. The remake is
 * an order of its own for the same teeth and services, and opens once created.
 */
export function RemakeDialog({ orderId, deadline, open, onOpenChange }: RemakeDialogProps) {
  const router = useRouter();
  const requestRemake = useRequestRemakeMutation(orderId);
  const { isPending } = requestRemake;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RemakeInput>({
    resolver: zodResolver(remakeSchema),
    defaultValues: { reason: "" },
  });
  const reasonError = errors.reason?.message;

  // Awaited instead of using the callbacks of `mutate`: once the remake exists this dialog is
  // taken off the page, and callbacks of an unmounted component are not called.
  const onSubmit = async (input: RemakeInput) => {
    try {
      const remake = await requestRemake.mutateAsync(input);
      toast.success(`Remake ordered as #${remake.orderId}`);
      onOpenChange(false);
      router.push(`/order/${remake.orderId}`);
    } catch (error) {
      toast.error(
        isApiError(error, "NO_CAPACITY")
          ? "The lab has no free capacity right now. Please try again later."
          : isApiError(error, "INVALID_TRANSITION")
            ? "A remake can no longer be requested for this order."
            : "Couldn't request the remake"
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request a remake of order #{orderId}</DialogTitle>
          <DialogDescription>
            The same lab makes the same work again, free of charge and with standard priority.
            {deadline && ` A remake can be requested until ${formatLongDate(deadline)}.`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <label htmlFor="remakeReason" className="mb-1 block text-sm text-strong/60">
            What is wrong with the work?*
          </label>
          <Textarea rows={4} {...fieldA11y("remakeReason", reasonError)} {...register("reason")} />
          {reasonError && (
            <p
              id={errorId("remakeReason")}
              role="alert"
              className="mt-0.5 text-xs text-destructive"
            >
              {reasonError}
            </p>
          )}
          <DialogFooter className="mt-4">
            <DialogClose render={<Button type="button" variant="outline" disabled={isPending} />}>
              Close
            </DialogClose>
            <Button type="submit" disabled={isPending}>
              {isPending && <Spinner />}
              Request remake
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
