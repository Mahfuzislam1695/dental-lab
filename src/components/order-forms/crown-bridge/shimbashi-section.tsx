import { ARTICULATOR_OPTIONS, INCISAL_EMBRASURE_OPTIONS } from "@/lib/constants/crown-bridge";

import { CheckHeading } from "../check-heading";
import type { CrownBridgeFormValues } from "../crown-bridge-values";
import { CheckboxListField } from "../fields/checkbox-list-field";
import { TextField } from "../fields/text-field";

/** Shimbashi measurements, articulator and incisal embrasure. */
export function ShimbashiSection() {
  return (
    <div className="grid gap-6 text-left md:grid-cols-3">
      <section>
        <CheckHeading>Shimbashi</CheckHeading>
        <div className="grid w-5/6 grid-cols-2 gap-6">
          <TextField<CrownBridgeFormValues> name="preMm" label="Pre (mm)" type="number" />
          <TextField<CrownBridgeFormValues> name="post" label="Post (mm)" type="number" />
        </div>
      </section>
      <section>
        <CheckHeading>Type of articulator desired</CheckHeading>
        <TextField<CrownBridgeFormValues>
          name="articulatorDesired"
          label="Type of articulator desired"
          className="w-5/6"
        />
        <CheckboxListField<CrownBridgeFormValues>
          name="articulatorOption"
          legend="Articulator"
          options={ARTICULATOR_OPTIONS}
          className="mt-2"
        />
      </section>
      <section>
        <CheckHeading>Incisal embrasure</CheckHeading>
        <CheckboxListField<CrownBridgeFormValues>
          name="incisalEmbrasureOption"
          legend="Incisal embrasure"
          options={INCISAL_EMBRASURE_OPTIONS}
          className="ml-8"
        />
      </section>
    </div>
  );
}
