"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { errorId, fieldA11y } from "@/components/shared/form-field";
import { UnderlineInput, UnderlineSelect } from "@/components/shared/underline-controls";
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
import { FilePicker } from "@/features/order-wizard/components/file-picker";
import { getEarliestDueDate, getTurnaroundDays } from "@/features/orders/due-date";
import { SHIPPING_METHOD_LABELS } from "@/features/orders/labels";
import { useUpdateOrderRequestMutation } from "@/features/orders/queries";
import { updateOrderRequestSchema, type UpdateOrderRequestInput } from "@/features/orders/schemas";
import { useProductsQuery } from "@/features/pricing/queries";
import { isApiError } from "@/lib/api-error";
import { ACCEPTED_FILE_HINT, describeFileError, storeFile } from "@/lib/files";
import { formatDateKey } from "@/lib/format";
import { SHIPPING_METHODS, type Order } from "@/types/order";

interface ChangeRequestDialogProps {
  order: Order;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Lets the client lab change what it asked for before the service lab starts:
 * comments, due date, shipping method and attached files. What was ordered and
 * paid for stays.
 */
export function ChangeRequestDialog({ order, open, onOpenChange }: ChangeRequestDialogProps) {
  const updateRequest = useUpdateOrderRequestMutation(order.orderId);
  const { data: products = [] } = useProductsQuery();
  const [storing, setStoring] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<UpdateOrderRequestInput>({
    resolver: zodResolver(updateOrderRequestSchema),
    defaultValues: {
      prescriptionComments: order.prescriptionComments,
      dueDate: order.dueDate,
      shippingMethod: order.shipping.method,
      files: order.files,
    },
  });
  const files = useWatch({ control, name: "files" });
  const busy = updateRequest.isPending || storing;
  const earliest = getEarliestDueDate(
    getTurnaroundDays(
      order.serviceDetails.map((service) => service.productId),
      products,
      order.priority
    ),
    new Date()
  );

  const attachFiles = async (chosen: File[]) => {
    if (chosen.length === 0) return;
    setStoring(true);
    // One rejected file must not keep the others from being attached.
    const results = await Promise.allSettled(chosen.map((file) => storeFile(file)));
    setStoring(false);

    const stored = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : []
    );
    setValue("files", [...files, ...stored], { shouldDirty: true });
    const failure = results.find((result) => result.status === "rejected");
    if (failure) toast.error(describeFileError(failure.reason));
  };

  // Awaited instead of using the callbacks of `mutate`: the saved order gives this dialog a
  // new `key`, and callbacks of the replaced component are not called.
  const onSubmit = async (values: UpdateOrderRequestInput) => {
    try {
      await updateRequest.mutateAsync(values);
      toast.success("Request updated");
      onOpenChange(false);
    } catch (error) {
      toast.error(
        isApiError(error, "INVALID_TRANSITION")
          ? "The lab has started working, so the request can no longer be changed."
          : isApiError(error, "VALIDATION")
            ? `The lab cannot deliver before ${formatDateKey(earliest)}.`
            : "Couldn't update the request"
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Change the request of order #{order.orderId}</DialogTitle>
          <DialogDescription>
            Possible until the service lab starts working. The ordered services and teeth cannot be
            changed; cancel the order and place a new one for that.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 text-left">
          <div>
            <label htmlFor="requestComments" className="mb-1 block text-sm text-strong/60">
              Comments for the lab
            </label>
            <Textarea rows={3} id="requestComments" {...register("prescriptionComments")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="requestDueDate" className="mb-1 block text-sm text-strong/60">
                Due date*
              </label>
              <UnderlineInput
                type="date"
                {...fieldA11y("requestDueDate", errors.dueDate?.message)}
                {...register("dueDate")}
              />
              <p className="mt-1 text-xs text-detail-label">
                A new date cannot be before {formatDateKey(earliest)}.
              </p>
              {errors.dueDate?.message && (
                <p
                  id={errorId("requestDueDate")}
                  role="alert"
                  className="mt-0.5 text-xs text-destructive"
                >
                  {errors.dueDate.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="requestShipping" className="mb-1 block text-sm text-strong/60">
                Shipping method*
              </label>
              <UnderlineSelect id="requestShipping" {...register("shippingMethod")}>
                {SHIPPING_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {SHIPPING_METHOD_LABELS[method]}
                  </option>
                ))}
              </UnderlineSelect>
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm text-strong/60">Files</p>
            {files.length === 0 ? (
              <p className="text-sm text-detail-label">No files attached.</p>
            ) : (
              <ul aria-label="Attached files" className="mb-2 flex flex-col gap-1">
                {files.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-file-row px-2 py-1 text-sm"
                  >
                    <span className="min-w-0 break-all">{file.name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      onClick={() =>
                        setValue(
                          "files",
                          files.filter((candidate) => candidate.id !== file.id),
                          { shouldDirty: true }
                        )
                      }
                      className="flex size-7 shrink-0 items-center justify-center rounded-full text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 flex items-center gap-2">
              <FilePicker
                label="Add files"
                variant="pale"
                multiple
                onSelect={(chosen) => void attachFiles(chosen)}
              />
              {storing && <Spinner aria-label="Storing files" />}
            </div>
            <p className="mt-1 text-xs text-detail-label">{ACCEPTED_FILE_HINT}</p>
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={busy} />}>
              Close
            </DialogClose>
            <Button type="submit" disabled={busy}>
              {updateRequest.isPending && <Spinner />}
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
