"use client";

import { useFormContext } from "react-hook-form";

import { fieldA11y, FormField, FormSectionTitle } from "@/components/shared/form-field";
import { FormColumns } from "@/components/shared/form-layout";
import { UnderlineInput, UnderlineSelect } from "@/components/shared/underline-controls";
import { useSettingsQuery } from "@/features/settings/queries";
import { DETAIL_FORMS, PRODUCT_CATEGORIES, PRODUCT_UNITS } from "@/types/product";

import type { ProductInput } from "../schemas";
import { CATEGORY_LABELS, DETAIL_FORM_LABELS, UNIT_LABELS } from "../labels";

/**
 * The inputs of a service, shared by the add and update forms.
 * Must be rendered inside a react-hook-form `<FormProvider>`.
 */
export function ProductFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProductInput>();
  const { data: settings } = useSettingsQuery();
  const priceLabel = settings ? `Price (${settings.currency})*` : "Price*";

  return (
    <FormColumns>
      <div>
        <FormSectionTitle>Service details</FormSectionTitle>
        <FormField label="Service name*" htmlFor="name" error={errors.name?.message}>
          <UnderlineInput
            placeholder="Service name"
            autoComplete="off"
            {...fieldA11y("name", errors.name?.message)}
            {...register("name")}
          />
        </FormField>
        <FormField label="Category*" htmlFor="category" error={errors.category?.message}>
          <UnderlineSelect
            {...fieldA11y("category", errors.category?.message)}
            {...register("category")}
          >
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </UnderlineSelect>
        </FormField>
        <FormField label="Detail forms" htmlFor="detailForm" error={errors.detailForm?.message}>
          <UnderlineSelect
            {...fieldA11y("detailForm", errors.detailForm?.message)}
            {...register("detailForm")}
          >
            {DETAIL_FORMS.map((detailForm) => (
              <option key={detailForm} value={detailForm}>
                {DETAIL_FORM_LABELS[detailForm]}
              </option>
            ))}
          </UnderlineSelect>
        </FormField>
      </div>
      <div>
        <FormSectionTitle>Price and delivery</FormSectionTitle>
        <FormField label={priceLabel} htmlFor="unitPrice" error={errors.unitPrice?.message}>
          <UnderlineInput
            inputMode="decimal"
            placeholder="0.00"
            autoComplete="off"
            {...fieldA11y("unitPrice", errors.unitPrice?.message)}
            {...register("unitPrice")}
          />
        </FormField>
        <FormField label="Unit*" htmlFor="unit" error={errors.unit?.message}>
          <UnderlineSelect {...fieldA11y("unit", errors.unit?.message)} {...register("unit")}>
            {PRODUCT_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {UNIT_LABELS[unit]}
              </option>
            ))}
          </UnderlineSelect>
        </FormField>
        <FormField
          label="Turnaround in working days*"
          htmlFor="turnaroundDays"
          error={errors.turnaroundDays?.message}
        >
          <UnderlineInput
            inputMode="numeric"
            autoComplete="off"
            {...fieldA11y("turnaroundDays", errors.turnaroundDays?.message)}
            {...register("turnaroundDays")}
          />
        </FormField>
        <div className="pt-6 pl-6 text-left">
          <label className="flex w-fit cursor-pointer items-center gap-2 text-base text-ink">
            <input
              type="checkbox"
              aria-describedby="active-hint"
              className="size-5 shrink-0 accent-azure"
              {...register("active")}
            />
            Active
          </label>
          <p id="active-hint" className="mt-1 text-sm text-label">
            Inactive services stay on existing orders but cannot be ordered.
          </p>
        </div>
      </div>
    </FormColumns>
  );
}
