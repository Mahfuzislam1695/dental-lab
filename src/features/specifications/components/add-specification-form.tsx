"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormSectionTitle } from "@/components/shared/form-field";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { GradientButton } from "@/components/shared/gradient-button";
import { isApiError } from "@/lib/api-error";

import { useCreateSpecificationMutation } from "../queries";
import { specificationSchema, type SpecificationInput } from "../schemas";
import { SpecificationFields } from "./specification-fields";

export function AddSpecificationForm() {
  const router = useRouter();
  const createSpecification = useCreateSpecificationMutation();

  const form = useForm<SpecificationInput>({
    resolver: zodResolver(specificationSchema),
    defaultValues: { title: "", description: "" },
  });

  const onSubmit = (values: SpecificationInput) => {
    createSpecification.mutate(values, {
      onSuccess: () => router.push("/lab-specification"),
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_TITLE")
            ? "Lab specification title is already exist"
            : "Couldn't Add Lab specification"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns className="md:w-full">
          <div>
            <FormSectionTitle>User profile details</FormSectionTitle>
            <SpecificationFields />
          </div>
        </FormColumns>
        <FormActions className="md:w-1/2">
          <GradientButton type="submit" loading={createSpecification.isPending}>
            Add Specification
          </GradientButton>
        </FormActions>
      </form>
    </FormProvider>
  );
}
