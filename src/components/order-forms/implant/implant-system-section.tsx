import { IconHeading } from "@/components/shared/icon-heading";
import { IMPLANT_SYSTEMS } from "@/lib/constants/implant";

import { RadioField } from "../fields/radio-field";
import { TextField } from "../fields/text-field";
import type { ImplantFormValues } from "../implant-values";

export function ImplantSystemSection() {
  return (
    <section className="text-left">
      <IconHeading>Choose implant system</IconHeading>
      <RadioField<ImplantFormValues>
        name="implant"
        legend="Please choose implant system"
        options={IMPLANT_SYSTEMS}
        row
        className="mb-2"
      />
      <TextField<ImplantFormValues>
        name="specifyImplant"
        label="Specify other implant system"
        className="md:w-1/2"
      />
    </section>
  );
}
