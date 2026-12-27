import type { DentalImplantDetail } from "@/types/order";

import { DetailCard } from "./detail-card";
import { DetailList, withUnit } from "./detail-list";

const MARGIN_SIDES = [
  ["facial", "Facial"],
  ["mesial", "Mesial"],
  ["lingual", "Lingual"],
  ["distal", "Distal"],
] as const;

/** Read-only implant details of one tooth. */
export function ImplantDetails({ detail }: { detail: DentalImplantDetail }) {
  const marginDepth = MARGIN_SIDES.flatMap(([field, side]) =>
    detail[field] ? [`${withUnit(detail[field], "mm")} ${side}`] : []
  );

  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-6">
      <div className="flex flex-col gap-4 md:gap-6">
        <DetailCard title="Type of implant processes & products">
          <DetailList
            items={[
              { label: "Restoration design", value: detail.restoration },
              { label: "Products", value: detail.products },
            ]}
          />
        </DetailCard>
        <DetailCard title="Full arch restoration implant denture">
          <DetailList items={[{ label: "Denture type", value: detail.denture }]} />
        </DetailCard>
        <DetailCard title="Milled titanium implant bars">
          <DetailList
            items={[
              { label: "Fixed implant bar", value: detail.fixedImplant },
              { label: "Fixed removable implant bar", value: detail.fixedRemovable },
              { label: "Attachment type", value: detail.attachment },
            ]}
          />
        </DetailCard>
        <DetailCard title="Abutment details">
          <DetailList
            items={[
              { label: "Custom abutment", value: detail.customAbutment },
              {
                label: "Abutment margin depth",
                value: marginDepth.map((depth) => <div key={depth}>{depth}</div>),
              },
              { label: "Abutment margin design", value: detail.abutmentMarginDesign },
              { label: "Abutment emergency profile", value: detail.abutmentEmergency },
            ]}
          />
        </DetailCard>
      </div>
      <div className="flex flex-col gap-4 md:gap-6">
        <DetailCard title="Special instructions">
          <DetailList
            items={[
              { label: "Type of impressioncoping/scan body used", value: detail.typeOf },
              { label: "Details of impressioncoping/scan body", value: detail.detailsOf },
              { label: "Additional information", value: detail.additional },
            ]}
          />
        </DetailCard>
        <DetailCard title="Other details">
          <DetailList
            items={[
              { label: "Procedure", value: detail.procedure },
              { label: "Teeth", value: detail.teeth },
              { label: "Tissue shade", value: detail.tissue },
            ]}
          />
        </DetailCard>
        <DetailCard title="Tissue compression">
          <DetailList
            items={[{ label: "Implants and pontics", value: detail.implantsAndPontics }]}
          />
        </DetailCard>
      </div>
    </div>
  );
}
