import { IconHeading } from "@/components/shared/icon-heading";

import { TextField } from "../fields/text-field";
import type { ImplantFormValues } from "../implant-values";

export function SpecialInstructionsSection() {
  return (
    <section className="text-left">
      <IconHeading>Special instructions</IconHeading>
      <div className="grid gap-6 md:grid-cols-3">
        <TextField<ImplantFormValues>
          name="typeOf"
          label="Type of impression coping/scan body used"
        />
        <TextField<ImplantFormValues>
          name="detailsOf"
          label="Details of impression coping/scan body"
        />
        <TextField<ImplantFormValues> name="additional" label="Additional information" />
      </div>
    </section>
  );
}
