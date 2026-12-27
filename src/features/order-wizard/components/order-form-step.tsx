"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { PrescriptionFields } from "@/components/order-forms/prescription-fields";
import { SectionDivider } from "@/components/order-forms/section-divider";
import { hasDetailForms } from "@/components/order-forms/teeth-details-editor";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { SolidButton } from "@/components/shared/solid-button";
import { Separator } from "@/components/ui/separator";
import { getEarliestDueDate, getTurnaroundDays } from "@/features/orders/due-date";
import { useProductsQuery } from "@/features/pricing/queries";
import { useSettingsQuery } from "@/features/settings/queries";
import { formatDateKey } from "@/lib/format";

import { orderFormSchema, type OrderFormValues } from "../schemas";
import { useOrderWizardStore } from "../store";
import { Confirmation } from "./confirmation";
import { DeliveryFields } from "./delivery-fields";
import { ServicePicker } from "./service-picker";
import { TeethDetails } from "./teeth-details";
import { UploadFields } from "./upload-fields";

/**
 * The service picker and the detail panels contain forms of their own, so the
 * order form cannot wrap them. Its submit button is tied to it by id.
 */
const FORM_ID = "order-form";

/** Rush fee shown until the platform settings have loaded. */
const DEFAULT_RUSH_FEE_PERCENT = 25;

/** Step one: prescription, services, delivery, and optional per-tooth details. */
export function OrderFormStep() {
  const [showDetails, setShowDetails] = useState(false);
  const [today] = useState(() => new Date());
  const services = useOrderWizardStore((state) => state.services);
  const submitForm = useOrderWizardStore((state) => state.submitForm);
  const { data: products = [] } = useProductsQuery();
  const { data: settings } = useSettingsQuery();

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: useOrderWizardStore.getState().form,
  });
  const priority = useWatch({ control: form.control, name: "priority" });

  const turnaroundDays = getTurnaroundDays(
    services.map((service) => service.productId),
    products,
    priority
  );
  const earliestDueDate = getEarliestDueDate(turnaroundDays, today);
  const canAddDetails = services.some(hasDetailForms);

  const onSubmit = (values: OrderFormValues) => {
    if (services.length === 0) {
      toast.error("Please add at least one service");
      return;
    }
    if (values.dueDate < earliestDueDate) {
      form.setError(
        "dueDate",
        { message: `The earliest possible due date is ${formatDateKey(earliestDueDate)}` },
        { shouldFocus: true }
      );
      return;
    }
    submitForm(values);
  };

  return (
    <PageCard>
      <PageHeading title="Add new order" />
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Add new order" }]} />
      <Separator className="mt-2 mb-4" />

      <FormProvider {...form}>
        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <PrescriptionFields />
          <UploadFields />
        </form>
      </FormProvider>

      <ServicePicker />
      <SectionDivider className="mt-4 mb-2" />

      {/* Below the services, which decide the earliest due date. Bound to the form by id. */}
      <FormProvider {...form}>
        <DeliveryFields
          earliestDueDate={earliestDueDate}
          turnaroundDays={turnaroundDays}
          rushFeePercent={settings?.rushFeePercent ?? DEFAULT_RUSH_FEE_PERCENT}
        />
      </FormProvider>
      <SectionDivider className="mt-4 mb-2" />

      {showDetails && canAddDetails && (
        <>
          <TeethDetails />
          <Confirmation />
        </>
      )}

      <div className="my-8 flex flex-row-reverse gap-4">
        <SolidButton type="submit" form={FORM_ID}>
          Continue to payment
        </SolidButton>
        {!showDetails && canAddDetails && (
          <SolidButton variant="outline" onClick={() => setShowDetails(true)}>
            Add more details
          </SolidButton>
        )}
      </div>
    </PageCard>
  );
}
