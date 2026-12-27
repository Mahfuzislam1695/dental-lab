"use client";

import { FormProvider, useForm } from "react-hook-form";

import type { DentalImplantFields } from "@/types/order";

import { toImplantFormValues, type ImplantFormValues } from "../implant-values";
import { SectionDivider } from "../section-divider";
import { AbutmentSection } from "./abutment-section";
import { ImplantProductsSection } from "./implant-products-section";
import { ImplantSystemSection } from "./implant-system-section";
import { OtherDetailsSection } from "./other-details-section";
import { SpecialInstructionsSection } from "./special-instructions-section";

interface ImplantFormProps {
  /** Details saved earlier for this tooth, if any. */
  defaultValues?: DentalImplantFields;
  onSave: (values: ImplantFormValues) => void;
  /** The submit button, placed at the bottom right. */
  actions: React.ReactNode;
}

/**
 * Dental implant details of one tooth. Every value is optional. Give the
 * form a `key` per tooth so it starts from that tooth's saved details.
 */
export function ImplantForm({ defaultValues, onSave, actions }: ImplantFormProps) {
  const form = useForm<ImplantFormValues>({
    defaultValues: toImplantFormValues(defaultValues),
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSave)} noValidate className="text-base">
        <ImplantSystemSection />
        <SectionDivider />
        <ImplantProductsSection />
        <SectionDivider className="mt-4 mb-6" />
        <AbutmentSection />
        <SectionDivider className="my-6" />
        <SpecialInstructionsSection />
        <SectionDivider />
        <OtherDetailsSection />
        <div className="mt-8 flex flex-row-reverse gap-4">{actions}</div>
      </form>
    </FormProvider>
  );
}
