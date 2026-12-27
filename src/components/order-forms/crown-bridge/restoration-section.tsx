"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { IconHeading } from "@/components/shared/icon-heading";
import { LABIAL_MARGINS, MARGIN_ADAPTATIONS } from "@/lib/constants/crown-bridge";
import { toOptions } from "@/lib/constants/option";
import {
  OCCLUSION_CONTACTS,
  OCCLUSION_TYPES,
  RESTORATION_BRANDS,
  RESTORATION_TYPES,
} from "@/lib/constants/restoration";

import type { CrownBridgeFormValues } from "../crown-bridge-values";
import { RadioField } from "../fields/radio-field";
import { SelectField } from "../fields/select-field";
import { TextField } from "../fields/text-field";

const RESTORATION_OPTIONS = toOptions(RESTORATION_TYPES);
const OCCLUSION_OPTIONS = toOptions(OCCLUSION_TYPES);

/** Restoration material, occlusion and margin choices. */
export function RestorationSection() {
  const { control, setValue } = useFormContext<CrownBridgeFormValues>();
  const [restorationType, occlusion] = useWatch({
    control,
    name: ["restorationType", "occlusion"],
  });

  return (
    <div className="grid gap-6 text-left md:grid-cols-3">
      <section>
        <IconHeading>Type of restoration</IconHeading>
        <RadioField<CrownBridgeFormValues>
          name="restorationType"
          legend="Select restoration type"
          options={RESTORATION_OPTIONS}
          // Brands belong to one restoration type.
          onValueChange={() => setValue("brand_type", "")}
          className="mt-4"
        />
        <SelectField<CrownBridgeFormValues>
          name="brand_type"
          label="Select brand/sub type"
          options={RESTORATION_BRANDS[restorationType] ?? []}
          className="mt-4 mb-6"
        />
        <TextField<CrownBridgeFormValues>
          name="note"
          label="Others/Comments/Notes"
          className="w-3/4"
        />
      </section>

      <section>
        <IconHeading>Case specifications</IconHeading>
        <RadioField<CrownBridgeFormValues>
          name="occlusion"
          legend="Occlusion"
          options={OCCLUSION_OPTIONS}
          // Contact choices belong to one occlusion group.
          onValueChange={() => setValue("contact", "")}
          className="mt-4"
        />
        <SelectField<CrownBridgeFormValues>
          name="contact"
          label="Select centric contact"
          options={OCCLUSION_CONTACTS[occlusion] ?? []}
          className="mt-4 mb-6 w-3/4"
        />
        <TextField<CrownBridgeFormValues> name="ofFoils" label="# of Foils" className="w-3/4" />
        <TextField<CrownBridgeFormValues>
          name="comments"
          label="Others/Comments/Notes"
          className="mt-4 w-3/4"
        />
      </section>

      <section aria-label="Margins">
        <RadioField<CrownBridgeFormValues>
          name="marginAdaptation"
          legend="Margin adaptation"
          options={MARGIN_ADAPTATIONS}
          className="md:mt-14"
        />
        <RadioField<CrownBridgeFormValues>
          name="labialMargin"
          legend="Labial margin"
          options={LABIAL_MARGINS}
          className="mt-4"
        />
      </section>
    </div>
  );
}
