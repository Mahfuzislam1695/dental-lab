"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormSectionTitle } from "@/components/shared/form-field";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { GradientButton } from "@/components/shared/gradient-button";
import { isApiError } from "@/lib/api-error";
import type { Specification } from "@/types/specification";

import { useUpdateSpecificationMutation } from "../queries";
import { specificationSchema, type SpecificationInput } from "../schemas";
import { SpecificationFields } from "./specification-fields";

export function UpdateSpecificationForm({ specification }: { specification: Specification }) {
  const router = useRouter();
  const updateSpecification = useUpdateSpecificationMutation(specification._id);

  const form = useForm<SpecificationInput>({
    resolver: zodResolver(specificationSchema),
    defaultValues: {
      title: specification.title,
      description: specification.description,
    },
  });

  const onSubmit = (values: SpecificationInput) => {
    updateSpecification.mutate(values, {
      onSuccess: () => {
        toast.success("Successfully updated the Lab Specification");
        router.push("/lab-specification");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_TITLE")
            ? "Lab specification title is already exist"
            : "Couldn't update the Specification"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns className="md:w-full">
          <div>
            <FormSectionTitle>Lab specification details</FormSectionTitle>
            <SpecificationFields />
          </div>
        </FormColumns>
        <FormActions className="md:w-1/2">
          <GradientButton type="submit" loading={updateSpecification.isPending}>
            Update Specification
          </GradientButton>
        </FormActions>
      </form>
    </FormProvider>
  );
}
