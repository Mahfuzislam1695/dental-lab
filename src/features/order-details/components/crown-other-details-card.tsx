import type { CrownBridgeDetail } from "@/types/order";

import { CheckedList } from "./checked-list";
import { DetailCard } from "./detail-card";
import { DetailList, withUnit } from "./detail-list";

/** Matrices, vertical opening, Shimbashi measurements and articulator of a crown. */
export function CrownOtherDetailsCard({ detail }: { detail: CrownBridgeDetail }) {
  return (
    <DetailCard title="Other details">
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
        <DetailList
          items={[
            { label: "Shift midline", value: detail.shiftMidline },
            { label: "Prep matrix", value: detail.prepMatrix },
            { label: "Temp matrix", value: detail.tempMatrix },
            { label: "Incisal matrix", value: detail.incisalMatrix },
            { label: "Bite Matrix", value: detail.biteMatrix },
            { label: "Opening vertical", value: detail.openingVertical },
            { label: "Opening vertical(mm)", value: withUnit(detail.openingVerticalMm, "mm") },
            { label: "Length of centrals", value: withUnit(detail.LengthOfCentralsMm, " mm") },
          ]}
        />
        <DetailList
          items={[
            {
              label: "Shimbashi",
              value: (
                <>
                  Pre <span className="text-detail-label">{detail.preMm || 0}mm</span>
                  &nbsp; Post <span className="text-detail-label">{detail.post || 0}mm</span>
                </>
              ),
            },
            {
              label: "Type of articulator desired",
              value: (
                <>
                  {detail.articulatorDesired}
                  <CheckedList items={detail.articulatorOption} label="Articulator options" />
                </>
              ),
            },
            {
              label: "Incisal embrasure",
              value: (
                <CheckedList items={detail.incisalEmbrasureOption} label="Incisal embrasure" />
              ),
            },
          ]}
          className="content-start"
        />
      </div>
    </DetailCard>
  );
}
