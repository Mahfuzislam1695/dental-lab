import type { CrownBridgeDetail } from "@/types/order";

import { CheckedList } from "./checked-list";
import { CrownOtherDetailsCard } from "./crown-other-details-card";
import { DetailCard } from "./detail-card";
import { DetailList, withUnit } from "./detail-list";
import { PonticTiles } from "./pontic-tiles";

/** Read-only crown and bridge details of one tooth. */
export function CrownDetails({ detail }: { detail: CrownBridgeDetail }) {
  const lengthening = [
    withUnit(detail.rl, "RL"),
    withUnit(detail.mm, "mm"),
    withUnit(detail.mm1, "mm"),
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-6">
      <DetailCard title="Type of restoration">
        <DetailList
          items={[
            { label: "Type of restoration", value: detail.restorationType },
            { label: "Brand/sub type", value: detail.brand_type },
            { label: "Comments/Notes", value: detail.note },
          ]}
        />
      </DetailCard>
      <DetailCard title="Case specifications">
        <DetailList
          items={[
            { label: "Occlusion", value: detail.occlusion },
            { label: "Centric contact", value: detail.contact },
            { label: "Comments/Notes", value: detail.comments },
          ]}
        />
      </DetailCard>
      <DetailCard title="Margin details">
        <DetailList
          items={[
            { label: "Margin adaptation", value: detail.marginAdaptation },
            { label: "Labial margin", value: detail.labialMargin },
          ]}
        />
      </DetailCard>
      <PonticTiles ponticDesign={detail.ponticDesign} contacts={detail.contacts} />
      <DetailCard title="Shade">
        <DetailList
          items={[
            { label: "Stump shade", value: detail.stampShade },
            { label: "Translucency", value: detail.translucency },
            { label: "Body shade", value: detail.bodyShade },
            { label: "Characterization", value: detail.characterization },
            { label: "Chroma", value: detail.chroma },
            { label: "Surface anatomy", value: detail.surfaceAnatomy },
            { label: "Value", value: detail.cValue },
            { label: "Halo", value: detail.halo },
          ]}
        />
      </DetailCard>
      <DetailCard title="Imaging before & after">
        <CheckedList items={detail.imagingBeforeOption} label="Imaging before and after" />
        <DetailList
          items={[
            { label: "Crown Lengthening", value: withUnit(detail.imagingmm, "mm") },
            { label: "LVI smile guide: ref#", value: detail.lvi },
          ]}
          className="mt-2"
        />
      </DetailCard>
      <DetailCard title="Diagnostic wax-up/treatment planning" className="md:col-span-2">
        <CheckedList items={detail.diagnosticOption} label="Diagnostic wax-up options" />
        <DetailList items={[{ label: "Crown Lengthening", value: lengthening }]} className="mt-2" />
      </DetailCard>
      <div className="md:col-span-2">
        <CrownOtherDetailsCard detail={detail} />
      </div>
    </div>
  );
}
