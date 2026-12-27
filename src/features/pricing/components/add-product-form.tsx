"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormActions } from "@/components/shared/form-layout";
import { SolidButton } from "@/components/shared/solid-button";
import { isApiError } from "@/lib/api-error";

import { useCreateProductMutation } from "../queries";
import { productSchema, type ProductInput } from "../schemas";
import { ProductFields } from "./product-fields";

/** The platform admin's form for a new service of the catalogue. */
export function AddProductForm() {
  const router = useRouter();
  const createProduct = useCreateProductMutation();

  const form = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      category: "fixed",
      unit: "tooth",
      unitPrice: "",
      turnaroundDays: "",
      detailForm: "none",
      active: true,
    },
  });

  const onSubmit = (values: ProductInput) => {
    createProduct.mutate(values, {
      onSuccess: () => {
        toast.success("Service added");
        router.push("/price");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_KEY")
            ? "A service with this name already exists"
            : "Couldn't add the service"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <ProductFields />
        <FormActions>
          <SolidButton type="submit" loading={createProduct.isPending}>
            Add Service
          </SolidButton>
        </FormActions>
      </form>
    </FormProvider>
  );
}
