import { IconHeading } from "@/components/shared/icon-heading";
import {
  ATTACHMENT_TYPES,
  DENTURE_TYPES,
  FIXED_IMPLANT_TYPES,
  FIXED_REMOVABLE_TYPES,
  IMPLANT_PRODUCTS,
  IMPLANT_RESTORATIONS,
} from "@/lib/constants/implant";

import { RadioField } from "../fields/radio-field";
import type { ImplantFormValues } from "../implant-values";

/** Restoration design, products, dentures and implant bars. */
export function ImplantProductsSection() {
  return (
    <div className="mt-4 grid gap-6 text-left md:grid-cols-3">
      <section>
        <IconHeading>Type of implant processes &amp; products</IconHeading>
        <RadioField<ImplantFormValues>
          name="restoration"
          legend="Restoration design"
          options={IMPLANT_RESTORATIONS}
          className="mt-4"
        />
        <RadioField<ImplantFormValues>
          name="products"
          legend="Products"
          options={IMPLANT_PRODUCTS}
          className="mt-4"
        />
      </section>
      <section>
        <IconHeading>Full arch restoration implant denture</IconHeading>
        <RadioField<ImplantFormValues>
          name="denture"
          legend="Denture type"
          options={DENTURE_TYPES}
          className="mt-4"
        />
      </section>
      <section>
        <IconHeading>Milled titanium implant bars</IconHeading>
        <RadioField<ImplantFormValues>
          name="fixedImplant"
          legend="Fixed implant bar"
          options={FIXED_IMPLANT_TYPES}
          className="mt-4"
        />
        <RadioField<ImplantFormValues>
          name="attachment"
          legend="Attachment type"
          options={ATTACHMENT_TYPES}
          className="mt-4"
        />
        <RadioField<ImplantFormValues>
          name="fixedRemovable"
          legend="Fixed removable implant bar"
          options={FIXED_REMOVABLE_TYPES}
          className="mt-4"
        />
      </section>
    </div>
  );
}
