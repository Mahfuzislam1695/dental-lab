"use client";

import { useParams } from "next/navigation";

import { ProductDetailsPage } from "./product-details-page";

/** Reads the service id from the URL. Rendered below the auth gate, so never prerendered. */
export function ProductRoute() {
  const { productId } = useParams<{ productId: string }>();
  return <ProductDetailsPage productId={productId} />;
}
