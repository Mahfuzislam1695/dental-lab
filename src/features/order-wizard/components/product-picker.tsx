"use client";

import { useFormContext } from "react-hook-form";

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

/** The catalogue as radio buttons, grouped by category, each with its price. */
export function ProductPicker({ products, currency, onProductChange }: ProductPickerProps) {
  const { register } = useFormContext<ServiceOptions>();
  const field = register("productId", {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onProductChange(event.target.value),
  });

  return (
    <div className="mb-2 flex flex-col gap-3">
      {PRODUCT_CATEGORIES.map((category) => {
        const offered = products.filter((product) => product.category === category);
        if (offered.length === 0) return null;
        return (
          <fieldset key={category}>
            <legend className="text-strong/60">{CATEGORY_LABELS[category]}</legend>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {offered.map((product) => (
                <label key={product._id} className="flex cursor-pointer items-start gap-2 py-1.5">
                  <input
                    type="radio"
                    value={product._id}
                    className="mt-0.5 size-5 shrink-0 accent-azure"
                    {...field}
                  />
                  <span>
                    {product.name}
                    <span className="block text-sm text-detail-label">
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
