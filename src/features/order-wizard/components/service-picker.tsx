"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";

import { ServiceCard } from "@/components/order-forms/service-card";
import { IconHeading } from "@/components/shared/icon-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { useProductsQuery } from "@/features/pricing/queries";
import { useSettingsQuery } from "@/features/settings/queries";

import { serviceOptionsSchema, type ServiceOptions } from "../schemas";
import { useOrderWizardStore } from "../store";
import { ArchPicker } from "./arch-picker";
import { ServiceOptionsForm } from "./service-options-form";
import { ToothChart } from "./tooth-chart";

const INCOMPLETE_MESSAGE = "Please add all service data";

const EMPTY_OPTIONS: ServiceOptions = { productId: "", serviceType: "", brand_type: "", note: "" };

/** Choose a service, pick its teeth or arches, and review what was added. */
export function ServicePicker() {
  const [targets, setTargets] = useState<number[]>([]);
  const { services, addServices, removeService } = useOrderWizardStore(
    useShallow((state) => ({
      services: state.services,
      addServices: state.addServices,
      removeService: state.removeService,
    }))
  );
  const { data: products, isPending, isError } = useProductsQuery();
  const { data: settings } = useSettingsQuery();

  const form = useForm<ServiceOptions>({
    resolver: zodResolver(serviceOptionsSchema),
    // The service has no default: none of its radio buttons starts out ticked.
    defaultValues: EMPTY_OPTIONS,
  });
  const productId = useWatch({ control: form.control, name: "productId" });

  if (isPending) return <LoadingState label="Loading services" />;
  if (isError)
    return <ErrorState description="The services could not be loaded. Please try again." />;

  const orderable = products.filter((product) => product.active);
  const product = orderable.find((candidate) => candidate._id === productId);
  const picksArches = product?.unit === "arch";
  const locked = services.map((service) => service.teethName);

  const toggleTarget = (target: number) => {
    setTargets((picked) =>
      picked.includes(target) ? picked.filter((other) => other !== target) : [...picked, target]
    );
  };

  const changeProduct = (nextProductId: string) => {
    const next = orderable.find((candidate) => candidate._id === nextProductId);
    // Teeth cannot be carried over to an arch product, nor arches to a tooth product.
    if (next?.unit !== product?.unit) setTargets([]);
    if (next?.detailForm === "none") {
      form.setValue("serviceType", "");
      form.setValue("brand_type", "");
    }
  };

  const handleAdd = (options: ServiceOptions) => {
    const needsRestoration = product !== undefined && product.detailForm !== "none";
    if (
      !product ||
      targets.length === 0 ||
      (needsRestoration && (!options.serviceType || !options.brand_type))
    ) {
      toast.error(INCOMPLETE_MESSAGE);
      return;
    }
    addServices(
      targets.map((teethName) => ({
        teethName,
        productId: product._id,
        serviceName: product.key,
        productName: product.name,
        unitPrice: product.unitPrice,
        detailForm: product.detailForm,
        serviceType: needsRestoration ? options.serviceType : "",
        brand_type: needsRestoration ? options.brand_type : "",
        note: options.note,
      }))
    );
    setTargets([]);
    form.reset({ ...EMPTY_OPTIONS, productId: product._id });
  };

  return (
    <div className="flex flex-col gap-6 text-left">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <IconHeading>{picksArches ? "Select arch" : "Select teeth"}</IconHeading>
          <p className="text-sm text-label" aria-live="polite">
            {targets.length === 0
              ? `Pick the ${picksArches ? "arch" : "teeth"}, then choose the service below.`
              : `${targets.length} picked`}
          </p>
        </div>
        {picksArches ? (
          <ArchPicker selected={targets} locked={locked} onToggle={toggleTarget} />
        ) : (
          <ToothChart selected={targets} locked={locked} onToggle={toggleTarget} />
        )}
        {services.length > 0 && (
          <ul aria-label="Added services" className="mt-4">
            {services.map((service) => (
              <ServiceCard
                key={service.teethName}
                service={service}
                onRemove={() => removeService(service.teethName)}
              />
            ))}
          </ul>
        )}
      </section>
      <section aria-label="Service">
        <FormProvider {...form}>
          <ServiceOptionsForm
            products={orderable}
            currency={settings?.currency ?? "USD"}
            product={product}
            onProductChange={changeProduct}
            onAdd={handleAdd}
            onIncomplete={() => toast.error(INCOMPLETE_MESSAGE)}
          />
        </FormProvider>
      </section>
    </div>
  );
}
