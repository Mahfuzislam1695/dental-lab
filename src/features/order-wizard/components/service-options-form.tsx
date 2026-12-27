"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { RadioField } from "@/components/order-forms/fields/radio-field";
import { SelectField } from "@/components/order-forms/fields/select-field";
import { TextField } from "@/components/order-forms/fields/text-field";
import { IconHeading } from "@/components/shared/icon-heading";
import { SolidButton } from "@/components/shared/solid-button";
import { toOptions } from "@/lib/constants/option";
import { RESTORATION_BRANDS, RESTORATION_TYPES } from "@/lib/constants/restoration";
import type { Product } from "@/types/product";

import type { ServiceOptions } from "../schemas";
import { ProductPicker } from "./product-picker";

const RESTORATION_OPTIONS = toOptions(RESTORATION_TYPES);

interface ServiceOptionsFormProps {
  products: Product[];
  currency: string;
  /** The product ticked in the picker, once one is. */
  product: Product | undefined;
  onProductChange: (productId: string) => void;
  onAdd: (options: ServiceOptions) => void;
  /** Called when "Add Service" is pressed before every choice is made. */
  onIncomplete: () => void;
}

/** Service, restoration type, brand and note for the teeth or arches picked beside it. */
export function ServiceOptionsForm({
  products,
  currency,
  product,
  onProductChange,
  onAdd,
  onIncomplete,
}: ServiceOptionsFormProps) {
  const form = useFormContext<ServiceOptions>();
  const serviceType = useWatch({ control: form.control, name: "serviceType" });
  // Dentures and appliances have no restoration type or brand.
  const hasRestoration = product !== undefined && product.detailForm !== "none";

  return (
    <form onSubmit={form.handleSubmit(onAdd, onIncomplete)} noValidate>
      <IconHeading>Dental service</IconHeading>
      <ProductPicker products={products} currency={currency} onProductChange={onProductChange} />
      {hasRestoration && (
        <>
          <IconHeading>Type of restoration</IconHeading>
          <RadioField<ServiceOptions>
            name="serviceType"
            legend="Select restoration type"
            options={RESTORATION_OPTIONS}
            // Brands belong to one restoration type.
            onValueChange={() => form.setValue("brand_type", "")}
          />
          <SelectField<ServiceOptions>
            name="brand_type"
            label="Select brand/sub type"
            options={RESTORATION_BRANDS[serviceType] ?? []}
            className="mt-4 mb-6"
          />
        </>
      )}
      <TextField<ServiceOptions> name="note" label="Others/Comments/Notes" />
      <div className="mt-6 flex justify-end">
        <SolidButton type="submit" variant="outline">
          Add Service
        </SolidButton>
      </div>
    </form>
  );
}
