import { IconHeading } from "@/components/shared/icon-heading";
import {
  PROCEDURE_STEPS,
  TEETH_QUALITIES,
  TISSUE_COMPRESSIONS,
  TISSUE_SHADES,
} from "@/lib/constants/implant";

import { RadioField } from "../fields/radio-field";
import type { ImplantFormValues } from "../implant-values";

/** Procedure step, teeth quality, tissue shade and tissue compression. */
export function OtherDetailsSection() {
  return (
    <div className="mt-4 grid gap-6 text-left md:grid-cols-3">
      <section>
        <IconHeading>Other details</IconHeading>
        <RadioField<ImplantFormValues>
          name="procedure"
          legend="Procedure"
          options={PROCEDURE_STEPS}
          className="mt-4"
        />
      </section>
      <section aria-label="Teeth and tissue">
        <RadioField<ImplantFormValues>
          name="teeth"
          legend="Teeth"
          options={TEETH_QUALITIES}
          className="md:mt-14"
        />
        <RadioField<ImplantFormValues>
          name="tissue"
          legend="Tissue shade"
          options={TISSUE_SHADES}
          className="mt-4"
        />
      </section>
      <section>
        <IconHeading>Tissue compression</IconHeading>
        <RadioField<ImplantFormValues>
          name="implantsAndPontics"
          legend="Implants and pontics"
          options={TISSUE_COMPRESSIONS}
          className="mt-4"
        />
      </section>
    </div>
  );
}
