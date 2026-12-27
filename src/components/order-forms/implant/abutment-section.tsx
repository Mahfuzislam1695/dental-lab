import { IconHeading } from "@/components/shared/icon-heading";
import {
  ABUTMENT_EMERGENCE_TYPES,
  ABUTMENT_MARGIN_DESIGNS,
  CUSTOM_ABUTMENT_TYPES,
} from "@/lib/constants/implant";

import { RadioField } from "../fields/radio-field";
import { TextField } from "../fields/text-field";
import type { ImplantFormValues } from "../implant-values";

export function AbutmentSection() {
  return (
    <section className="text-left">
      <IconHeading>Abutment details</IconHeading>
      <div className="grid gap-6 md:grid-cols-3">
        <RadioField<ImplantFormValues>
          name="customAbutment"
          legend="Custom abutment"
          options={CUSTOM_ABUTMENT_TYPES}
          className="mt-4"
        />
        <fieldset className="mt-4">
          <legend className="text-label">Abutment margin depth</legend>
          <div className="mt-2 grid grid-cols-2 gap-6 pr-6">
            <TextField<ImplantFormValues> name="facial" label="Facial" type="number" />
            <TextField<ImplantFormValues> name="mesial" label="Mesial" type="number" />
            <TextField<ImplantFormValues> name="lingual" label="Lingual" type="number" />
            <TextField<ImplantFormValues> name="distal" label="Distal" type="number" />
          </div>
        </fieldset>
        <div>
          <RadioField<ImplantFormValues>
            name="abutmentMarginDesign"
            legend="Abutment margin design"
            options={ABUTMENT_MARGIN_DESIGNS}
            className="mt-4"
          />
          <RadioField<ImplantFormValues>
            name="abutmentEmergency"
            legend="Abutment emergency profile"
            options={ABUTMENT_EMERGENCE_TYPES}
            className="mt-4"
          />
        </div>
      </div>
    </section>
  );
}
