"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { PrescriptionFields } from "@/components/order-forms/prescription-fields";
import { hasDetailForms } from "@/components/order-forms/teeth-details-editor";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageHeading } from "@/components/shared/page-heading";
import { SolidButton } from "@/components/shared/solid-button";
import { getEarliestDueDate, getTurnaroundDays } from "@/features/orders/due-date";
import { getOrderQuote } from "@/features/orders/pricing";
import { useProductsQuery } from "@/features/pricing/queries";
import { useSettingsQuery } from "@/features/settings/queries";
import { formatDateKey } from "@/lib/format";

import { orderFormSchema, type OrderFormValues } from "../schemas";
import { useOrderWizardStore } from "../store";
import { Confirmation } from "./confirmation";
import { DeliveryFields } from "./delivery-fields";
import { OrderSummary } from "./order-summary";
import { ServicePicker } from "./service-picker";
import { TeethDetails } from "./teeth-details";
import { UploadFields } from "./upload-fields";
import { WizardSection } from "./wizard-section";
import { WizardSteps } from "./wizard-steps";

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
  const fileCount = useOrderWizardStore((state) => state.files.length);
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

  const [dentistId, patientId, dueDate] = useWatch({
    control: form.control,
    name: ["dentistId", "patientId", "dueDate"],
  });
  const rushFeePercent = settings?.rushFeePercent ?? DEFAULT_RUSH_FEE_PERCENT;
  const quote = getOrderQuote(services, priority, rushFeePercent);
  const checks = [
    { label: "Dentist chosen", done: Boolean(dentistId) },
    { label: "Patient chosen", done: Boolean(patientId) },
    { label: "At least one service added", done: services.length > 0 },
    { label: "Due date set", done: dueDate !== "" && dueDate >= earliestDueDate },
  ];

  return (
    <div className="mt-4 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Add new order" }]} />
          <PageHeading title="Add new order" />
        </div>
        <WizardSteps current={0} />
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <FormProvider {...form}>
            <form
              id={FORM_ID}
              onSubmit={form.handleSubmit(onSubmit)}
              noValidate
              className="flex flex-col gap-4"
            >
              <WizardSection step={1} of={4}>
                <PrescriptionFields />
              </WizardSection>
              <WizardSection step={2} of={4}>
                <UploadFields />
              </WizardSection>
            </form>
          </FormProvider>

          <WizardSection step={3} of={4}>
            <ServicePicker />
          </WizardSection>

          {/* Below the services, which decide the earliest due date. Bound to the form by id. */}
          <WizardSection step={4} of={4}>
            <FormProvider {...form}>
              <DeliveryFields
                earliestDueDate={earliestDueDate}
                turnaroundDays={turnaroundDays}
                rushFeePercent={rushFeePercent}
              />
            </FormProvider>
          </WizardSection>

          {showDetails && canAddDetails && (
            <div className="rounded-2xl border border-rule bg-surface p-6 shadow-paper max-sm:p-4">
              <TeethDetails />
              <Confirmation />
            </div>
          )}
        </div>

        <OrderSummary
          quote={quote}
          currency={settings?.currency ?? "USD"}
          checks={checks}
          fileCount={fileCount}
          earliestDueDate={earliestDueDate}
          turnaroundDays={turnaroundDays}
        >
          <SolidButton type="submit" form={FORM_ID}>
            Continue to payment
          </SolidButton>
          {!showDetails && canAddDetails && (
            <SolidButton variant="outline" onClick={() => setShowDetails(true)}>
              Add more details
            </SolidButton>
          )}
        </OrderSummary>
      </div>
    </div>
  );
}
