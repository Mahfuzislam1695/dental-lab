"use client";

import { useFormContext } from "react-hook-form";

import { ServiceIcon } from "@/components/shared/service-icon";
import { CATEGORY_LABELS, UNIT_LABELS } from "@/features/pricing/labels";
import { formatMoney } from "@/lib/format";
import { PRODUCT_CATEGORIES, type Product } from "@/types/product";

import type { ServiceOptions } from "../schemas";

interface ProductPickerProps {
  /** Products that can be ordered. */
  products: Product[];
  currency: string;
  /** Called after another product is chosen. */
  onProductChange: (productId: string) => void;
}

/** The catalogue as cards to choose from, grouped by category, each with its price. */
export function ProductPicker({ products, currency, onProductChange }: ProductPickerProps) {
  const { register } = useFormContext<ServiceOptions>();
  const field = register("productId", {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onProductChange(event.target.value),
  });

  return (
    <div className="mb-4 flex flex-col gap-4">
      {PRODUCT_CATEGORIES.map((category) => {
        const offered = products.filter((product) => product.category === category);
        if (offered.length === 0) return null;
        return (
          <fieldset key={category}>
            <legend className="font-mono text-[11px] tracking-widest text-label uppercase">
              {CATEGORY_LABELS[category]}
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {offered.map((product) => (
                <label
                  key={product._id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-input bg-surface p-3 transition-colors hover:border-brand-solid-fg has-checked:border-brand-solid-fg has-checked:bg-pale-button has-checked:ring-2 has-checked:ring-brand-solid-fg/20 has-focus-visible:outline-2 has-focus-visible:outline-ring"
                >
                  <input type="radio" value={product._id} className="sr-only" {...field} />
                  <ServiceIcon service={product.key} className="size-10" />
                  <span className="min-w-0 font-medium text-ink">
                    {product.name}
                    <span className="block text-sm font-normal text-detail-label">
                      {formatMoney(product.unitPrice, currency)} {UNIT_LABELS[product.unit]}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
