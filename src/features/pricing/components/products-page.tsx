"use client";

import { useState } from "react";

import { AddLink } from "@/components/shared/add-link";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { SearchInput } from "@/components/shared/search-input";
import { useSettingsQuery } from "@/features/settings/queries";
import type { Product } from "@/types/product";

import { useProductsQuery } from "../queries";
import { ProductTable } from "./product-table";

function filterProducts(products: Product[], search: string): Product[] {
  const term = search.trim().toLowerCase();
  return term ? products.filter((product) => product.name.toLowerCase().includes(term)) : products;
}

/** "Services & Prices": the catalogue of services the platform sells, searchable by name. */
export function ProductsPage() {
  const [search, setSearch] = useState("");
  const products = useProductsQuery();
  const settings = useSettingsQuery();

  return (
    <PageCard>
      <PageHeading
        title="Services & Prices"
        action={<AddLink href="/price/add">Add service</AddLink>}
      />
      <div className="mb-4">
        <SearchInput label="Search service name" value={search} onValueChange={setSearch} />
      </div>
      {products.isPending || settings.isPending ? (
        <LoadingState label="Loading services" />
      ) : products.isError || settings.isError ? (
        <ErrorState />
      ) : (
        <ProductTable
          products={filterProducts(products.data, search)}
          currency={settings.data.currency}
        />
      )}
    </PageCard>
  );
}
