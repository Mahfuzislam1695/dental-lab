"use client";

import { FormProvider, useForm } from "react-hook-form";

import type { CrownBridgeFields } from "@/types/order";

import { toCrownBridgeFormValues, type CrownBridgeFormValues } from "../crown-bridge-values";
import { SectionDivider } from "../section-divider";
import { ImagingSection } from "./imaging-section";
import { PonticSection } from "./pontic-section";
import { RestorationSection } from "./restoration-section";
import { ShadeSection } from "./shade-section";
import { ShimbashiSection } from "./shimbashi-section";

interface CrownBridgeFormProps {
  /** Details saved earlier for this tooth, if any. */
  defaultValues?: CrownBridgeFields;
  onSave: (values: CrownBridgeFormValues) => void;
  /** The submit button, placed at the bottom right. */
  actions: React.ReactNode;
}

/**
 * Crown and bridge details of one tooth. Every value is optional. Give the
 * form a `key` per tooth so it starts from that tooth's saved details.
 */
export function CrownBridgeForm({ defaultValues, onSave, actions }: CrownBridgeFormProps) {
  const form = useForm<CrownBridgeFormValues>({
    defaultValues: toCrownBridgeFormValues(defaultValues),
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSave)} noValidate className="text-base">
        <RestorationSection />
        <SectionDivider />
        <PonticSection />
        <SectionDivider className="mt-4 mb-2" />
        <ShadeSection />
        <SectionDivider />
        <ImagingSection />
        <SectionDivider />
        <ShimbashiSection />
        <SectionDivider />
        <div className="mt-8 flex flex-row-reverse gap-4">{actions}</div>
      </form>
    </FormProvider>
  );
}
