"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { errorId, fieldA11y, FormField } from "@/components/shared/form-field";
import { IconHeading } from "@/components/shared/icon-heading";
import { UnderlineInput } from "@/components/shared/underline-controls";
import { PRIORITY_LABELS, SHIPPING_METHOD_LABELS } from "@/features/orders/labels";
import { formatDateKey } from "@/lib/format";
import { ORDER_PRIORITIES, SHIPPING_METHODS } from "@/types/order";

import type { OrderFormValues } from "../schemas";

interface DeliveryFieldsProps {
  /** First day the work can be due at the chosen priority, `yyyy-MM-dd`. */
  earliestDueDate: string;
  /** Working days the lab needs at the chosen priority. */
  turnaroundDays: number;
  rushFeePercent: number;
}

const radioClass = "size-4 shrink-0 accent-azure";

/** A radio button drawn as a card that lights up when chosen. */
const choiceClass =
  "mt-2 flex cursor-pointer items-center gap-2.5 rounded-xl border border-input bg-surface px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:border-brand-solid-fg has-checked:border-brand-solid-fg has-checked:bg-pale-button has-focus-visible:outline-2 has-focus-visible:outline-ring";

/** When the work is needed, how fast, and how it travels back. */
export function DeliveryFields({
  earliestDueDate,
  turnaroundDays,
  rushFeePercent,
}: DeliveryFieldsProps) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<OrderFormValues>();
  const dueDate = useWatch({ control, name: "dueDate" });
  const dueDateError = errors.dueDate?.message;
  const tooEarly = dueDate !== "" && dueDate < earliestDueDate;

  return (
    <section className="text-left">
      <IconHeading>Delivery</IconHeading>
      <div className="grid gap-6 md:grid-cols-3">
        <fieldset>
          <legend className="text-sm font-medium text-ink-soft">Priority</legend>
          {ORDER_PRIORITIES.map((priority) => (
            <label key={priority} className={choiceClass}>
              <input
                type="radio"
                value={priority}
                className={radioClass}
                {...register("priority")}
              />
              {PRIORITY_LABELS[priority]}
              {priority === "rush" && (
                <span className="text-xs font-normal text-detail-label">
                  +{rushFeePercent}%, half the turnaround
                </span>
              )}
            </label>
          ))}
        </fieldset>

        <FormField label="Due date*" htmlFor="dueDate" error={dueDateError} className="pt-0 pl-0">
          <UnderlineInput
            type="date"
            min={earliestDueDate}
            {...fieldA11y("dueDate", dueDateError)}
            aria-describedby={dueDateError ? errorId("dueDate") : "dueDate-hint"}
            {...register("dueDate")}
          />
          <p id="dueDate-hint" className="mt-1 text-xs text-detail-label">
            {turnaroundDays} working days needed. Earliest: {formatDateKey(earliestDueDate)}.{" "}
            {(dueDate === "" || tooEarly) && (
              <button
                type="button"
                className="font-medium text-primary underline-offset-2 hover:underline"
                onClick={() =>
                  setValue("dueDate", earliestDueDate, { shouldValidate: true, shouldDirty: true })
                }
              >
                Use this date
              </button>
            )}
          </p>
        </FormField>

        <fieldset>
          <legend className="text-sm font-medium text-ink-soft">Shipping</legend>
          {SHIPPING_METHODS.map((method) => (
            <label key={method} className={choiceClass}>
              <input
                type="radio"
                value={method}
                className={radioClass}
                {...register("shippingMethod")}
              />
              {SHIPPING_METHOD_LABELS[method]}
            </label>
          ))}
        </fieldset>
      </div>
    </section>
  );
}
