"use client";

import { StickyNote, Trash2 } from "lucide-react";

import { useToothNumbering } from "@/hooks/use-tooth-numbering";
import { formatToothLabel } from "@/lib/teeth";
import type { ServiceDetail } from "@/types/order";

interface ServiceCardProps {
  service: ServiceDetail;
  /** Shows a remove button when given. */
  onRemove?: () => void;
}

/** Summary of the service chosen for one tooth or arch. Renders a list item. */
export function ServiceCard({ service, onRemove }: ServiceCardProps) {
  const numbering = useToothNumbering();
  const target = formatToothLabel(service.teethName, numbering);

  return (
    <li className="relative rounded-xl border border-service-border bg-service p-4">
      <p className="w-3/4">
        {target} - <span className="text-brand-fg">{service.productName}</span>
      </p>
      {(service.serviceType || service.brand_type) && (
        <dl className="my-2 grid gap-x-2 gap-y-2 sm:grid-cols-12">
          <dt className="text-detail-label sm:col-span-5">Restoration type</dt>
          <dd className="sm:col-span-7">{service.serviceType}</dd>
          <dt className="text-detail-label sm:col-span-5">Brand/sub type</dt>
          <dd className="sm:col-span-7">{service.brand_type}</dd>
        </dl>
      )}
      {service.note && (
        <p className="mt-2 flex gap-2">
          <StickyNote aria-hidden className="size-6 shrink-0 text-hint" />
          <span className="sr-only">Note:</span>
          {service.note}
        </p>
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${target}`}
          onClick={onRemove}
          className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full text-strong/55 transition-colors hover:bg-strong/5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Trash2 className="size-4.5" />
        </button>
      )}
    </li>
  );
}
