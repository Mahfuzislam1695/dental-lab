"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { DeleteRecordButton } from "@/components/shared/delete-record-button";
import { FormActions } from "@/components/shared/form-layout";
import { SolidButton } from "@/components/shared/solid-button";
import { isApiError } from "@/lib/api-error";
import { fromCents } from "@/lib/format";
import type { Product } from "@/types/product";

import { useDeleteProductMutation, useUpdateProductMutation } from "../queries";
import { productSchema, type ProductInput } from "../schemas";
import { ProductFields } from "./product-fields";

/** The platform admin's form for changing a service of the catalogue. */
export function UpdateProductForm({ product }: { product: Product }) {
  const router = useRouter();
  const updateProduct = useUpdateProductMutation(product._id);
  const deleteProduct = useDeleteProductMutation();

  const form = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product.name,
      category: product.category,
      unit: product.unit,
      unitPrice: fromCents(product.unitPrice),
      turnaroundDays: String(product.turnaroundDays),
      detailForm: product.detailForm,
      active: product.active,
    },
  });

  const onSubmit = (values: ProductInput) => {
    updateProduct.mutate(values, {
      onSuccess: () => {
        toast.success("Service updated");
        router.push("/price");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_KEY")
            ? "A service with this name already exists"
            : "Couldn't update the service"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <ProductFields />
        <FormActions>
          <SolidButton type="submit" loading={updateProduct.isPending}>
            Update Service
          </SolidButton>
          <DeleteRecordButton
            label="Delete service"
            question="Delete this service?"
            description="The service is removed from the catalogue. A service that was ordered before cannot be deleted; switch it to inactive instead."
            onDelete={() => deleteProduct.mutateAsync(product._id)}
            successMessage="Successfully deleted the Service"
            inUseMessage="This service was ordered before. Set it to inactive instead."
            redirectTo="/price"
          />
        </FormActions>
      </form>
    </FormProvider>
  );
}
