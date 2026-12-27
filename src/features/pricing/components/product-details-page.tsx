"use client";

import { RecordCard, RecordHeader, RecordPage } from "@/components/shared/record-page";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { useSettingsQuery } from "@/features/settings/queries";
import { formatDate, formatMoney } from "@/lib/format";

import { CATEGORY_LABELS, UNIT_LABELS } from "../labels";
import { useProductQuery } from "../queries";
import { UpdateProductForm } from "./update-product-form";

/** Page of one service of the catalogue: key facts and the edit form. */
export function ProductDetailsPage({ productId }: { productId: string }) {
  const { data: product, isPending, isError } = useProductQuery(productId);
  const { data: settings } = useSettingsQuery();

  return (
    <RecordPage
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Services & Prices", href: "/price" },
        { label: "Service details" },
      ]}
    >
      {isPending ? (
        <RecordCard>
          <LoadingState label="Loading service" />
        </RecordCard>
      ) : isError ? (
        <RecordCard>
          <ErrorState
            title="Service not found"
            description="This service does not exist any more."
          />
        </RecordCard>
      ) : (
        <>
          <RecordHeader
            eyebrow={`Service · ${CATEGORY_LABELS[product.category]}`}
            title={product.name}
            badge={<AccountStatusBadge status={product.active ? "ACTIVE" : "INACTIVE"} />}
            facts={[
              {
                label: "Price",
                value: settings
                  ? `${formatMoney(product.unitPrice, settings.currency)} ${UNIT_LABELS[product.unit]}`
                  : "",
              },
              {
                label: "Turnaround",
                value: `${product.turnaroundDays} working ${product.turnaroundDays === 1 ? "day" : "days"}`,
              },
              { label: "Added", value: formatDate(product.createdAt) },
            ]}
          />
          <RecordCard>
            <UpdateProductForm key={product._id} product={product} />
          </RecordCard>
        </>
      )}
    </RecordPage>
  );
}
