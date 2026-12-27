import { IconHeading } from "@/components/shared/icon-heading";
import { DIAGNOSTIC_OPTIONS, IMAGING_OPTIONS } from "@/lib/constants/crown-bridge";

import { CheckHeading } from "../check-heading";
import type { CrownBridgeFormValues } from "../crown-bridge-values";
import { CheckboxListField } from "../fields/checkbox-list-field";
import { TextField } from "../fields/text-field";
import { YesNoField } from "../fields/yes-no-field";

/** Imaging references and the diagnostic wax-up plan. */
export function ImagingSection() {
  return (
    <div className="mb-4 grid gap-6 text-left md:grid-cols-3">
      <section>
        <IconHeading>Imaging before &amp; after</IconHeading>
        <CheckboxListField<CrownBridgeFormValues>
          name="imagingBeforeOption"
          legend="Imaging before & after"
          options={IMAGING_OPTIONS}
          className="mt-4"
        />
        <div className="mt-4 grid w-5/6 gap-6">
          <TextField<CrownBridgeFormValues> name="imagingmm" label="mm" type="number" />
          <TextField<CrownBridgeFormValues>
            name="lvi"
            label="LVI smile guide: ref#"
            type="number"
          />
        </div>
      </section>

      <section className="md:col-span-2">
        <IconHeading>Diagnostic wax-up/treatment planning</IconHeading>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="mt-2">
            <CheckboxListField<CrownBridgeFormValues>
              name="diagnosticOption"
              legend="Diagnostic wax-up/treatment planning"
              options={DIAGNOSTIC_OPTIONS}
            />
            <div className="mt-4 grid w-5/6 gap-6">
              <TextField<CrownBridgeFormValues> name="rl" label="RL" type="number" />
              <TextField<CrownBridgeFormValues> name="mm" label="mm" type="number" />
              <TextField<CrownBridgeFormValues> name="mm1" label="mm" type="number" />
            </div>
          </div>
          <div className="mt-2">
            <YesNoField<CrownBridgeFormValues> name="shiftMidline" label="Shift midline" />
            <YesNoField<CrownBridgeFormValues> name="prepMatrix" label="Prep matrix" />
            <YesNoField<CrownBridgeFormValues> name="tempMatrix" label="Temp matrix" />
            <YesNoField<CrownBridgeFormValues> name="incisalMatrix" label="Incisal matrix" />
            <YesNoField<CrownBridgeFormValues> name="biteMatrix" label="Bite Matrix" />
            <YesNoField<CrownBridgeFormValues> name="openingVertical" label="Opening Vertical" />
            <TextField<CrownBridgeFormValues>
              name="openingVerticalMm"
              label="Opening vertical (mm)"
              type="number"
              className="mt-2"
            />
            <CheckHeading className="mt-2">Length of centrals</CheckHeading>
            <TextField<CrownBridgeFormValues> name="LengthOfCentralsMm" label="mm" type="number" />
          </div>
        </div>
      </section>
    </div>
  );
}
