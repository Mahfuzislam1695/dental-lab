"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { SolidButton } from "@/components/shared/solid-button";
import { UnderlineInput } from "@/components/shared/underline-controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const shippingSchema = z.object({
  carrier: z.string().trim().min(1, "Carrier is required"),
  trackingNumber: z.string().trim().min(1, "Tracking number is required"),
});

export type ShippingValues = z.infer<typeof shippingSchema>;

interface ShippingDialogProps {
  open: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ShippingValues) => void;
}

/** Asks how a courier delivery travels before the order is marked as delivered. */
export function ShippingDialog({ open, pending, onOpenChange, onSubmit }: ShippingDialogProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ShippingValues>({
    resolver: zodResolver(shippingSchema),
    defaultValues: { carrier: "", trackingNumber: "" },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Shipping details</DialogTitle>
          <DialogDescription>
            This order travels by courier. The client lab sees the carrier and tracking number.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
          <FormField
            label="Carrier*"
            htmlFor="shippingCarrier"
            error={errors.carrier?.message}
            className="pt-0 pl-0"
          >
            <UnderlineInput
              autoComplete="off"
              placeholder="e.g. DHL"
              {...fieldA11y("shippingCarrier", errors.carrier?.message)}
              {...register("carrier")}
            />
          </FormField>
          <FormField
            label="Tracking number*"
            htmlFor="shippingTracking"
            error={errors.trackingNumber?.message}
            className="pt-0 pl-0"
          >
            <UnderlineInput
              autoComplete="off"
              {...fieldA11y("shippingTracking", errors.trackingNumber?.message)}
              {...register("trackingNumber")}
            />
          </FormField>
          <div className="flex justify-end">
            <SolidButton type="submit" loading={pending}>
              Mark as delivered
            </SolidButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
