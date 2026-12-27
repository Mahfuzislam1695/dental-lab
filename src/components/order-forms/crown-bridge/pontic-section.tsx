import { IconHeading } from "@/components/shared/icon-heading";
import { EMBRASURE_CONTACTS, PONTIC_DESIGNS } from "@/lib/constants/crown-bridge";

import type { CrownBridgeFormValues } from "../crown-bridge-values";
import { TileRadioField } from "../fields/tile-radio-field";

/** As many tiles per row as fit, so labels stay readable in narrow panels. */
const TILE_GRID = "grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))]";

/** Pontic design and embrasure contact, chosen from picture tiles. */
export function PonticSection() {
  return (
    <div className="my-4 grid gap-6 text-left md:grid-cols-2">
      <section>
        <IconHeading>Pontic design</IconHeading>
        <TileRadioField<CrownBridgeFormValues>
          name="ponticDesign"
          legend="Select pontic design"
          options={PONTIC_DESIGNS}
          className={TILE_GRID}
        />
      </section>
      <section>
        <IconHeading>Contacts (embrasures)</IconHeading>
        <TileRadioField<CrownBridgeFormValues>
          name="contacts"
          legend="Select contacts"
          options={EMBRASURE_CONTACTS}
          className={TILE_GRID}
        />
      </section>
    </div>
  );
}
