"use client";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";

import { useProductQuery } from "../queries";
import { UpdateProductForm } from "./update-product-form";

/** Edit screen for one service of the catalogue. */
export function ProductDetailsPage({ productId }: { productId: string }) {
  const { data: product, isPending, isError } = useProductQuery(productId);

  return (
    <PageCard>
      <PageHeading title="Services & Prices" />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Services & Prices", href: "/price" },
          { label: "Service details" },
        ]}
      />
      {isPending ? (
        <LoadingState label="Loading service" />
      ) : isError ? (
        <ErrorState title="Service not found" description="This service does not exist any more." />
      ) : (
        <UpdateProductForm key={product._id} product={product} />
      )}
    </PageCard>
  );
}
