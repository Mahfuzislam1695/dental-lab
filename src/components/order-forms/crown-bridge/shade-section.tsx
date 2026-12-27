import { IconHeading } from "@/components/shared/icon-heading";

import { CheckHeading } from "../check-heading";
import type { CrownBridgeFormValues } from "../crown-bridge-values";
import { TextField } from "../fields/text-field";

/** Shade values taken from the attached photos and the custom shade notes. */
export function ShadeSection() {
  return (
    <section className="my-4 text-left">
      <IconHeading>Shade</IconHeading>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <CheckHeading className="mt-4">Shade photos attached</CheckHeading>
          <div className="grid w-5/6 gap-6">
            <TextField<CrownBridgeFormValues> name="stampShade" label="Stump shade" />
            <TextField<CrownBridgeFormValues> name="bodyShade" label="Body shade" />
            <TextField<CrownBridgeFormValues> name="chroma" label="Chroma" />
            <TextField<CrownBridgeFormValues> name="cValue" label="CValue" />
          </div>
        </div>
        <div>
          <CheckHeading className="mt-4">Custom shade</CheckHeading>
          <div className="grid w-5/6 gap-6">
            <TextField<CrownBridgeFormValues> name="translucency" label="Translucency" />
            <TextField<CrownBridgeFormValues> name="characterization" label="Characterization" />
            <TextField<CrownBridgeFormValues> name="surfaceAnatomy" label="Surface anatomy" />
            <TextField<CrownBridgeFormValues> name="halo" label="Halo" />
          </div>
        </div>
      </div>
    </section>
  );
}
