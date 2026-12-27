"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useToothNumbering } from "@/hooks/use-tooth-numbering";
import { formatToothLabel } from "@/lib/teeth";
import type { CrownBridgeFields, DentalImplantFields, ServiceDetail } from "@/types/order";

import { detailPanelItemClass, detailPanelTriggerClass } from "./detail-panel";
import { ToothDetailsTabs } from "./tooth-details-tabs";

/** Products without detail forms (dentures, appliances) have nothing to fill in here. */
export function hasDetailForms(service: Pick<ServiceDetail, "detailForm">): boolean {
  return service.detailForm !== "none";
}

interface TeethDetailsEditorProps {
  services: ServiceDetail[];
  /** Saved crown and bridge details, by tooth number. */
  crownBridge: Record<number, CrownBridgeFields>;
  /** Saved implant details, by tooth number. */
  implants: Record<number, DentalImplantFields>;
  onSaveCrownBridge: (tooth: number, fields: CrownBridgeFields) => void;
  onSaveImplant: (tooth: number, fields: DentalImplantFields) => void;
  saveButton: React.ReactNode;
}

/** One collapsible panel per ordered tooth that has optional detail forms. */
export function TeethDetailsEditor({
  services,
  crownBridge,
  implants,
  onSaveCrownBridge,
  onSaveImplant,
  saveButton,
}: TeethDetailsEditorProps) {
  const numbering = useToothNumbering();

  return (
    <Accordion className="gap-4">
      {services.filter(hasDetailForms).map((service) => {
        const tooth = service.teethName;
        return (
          <AccordionItem key={tooth} value={tooth} className={detailPanelItemClass}>
            <AccordionTrigger className={detailPanelTriggerClass}>
              {formatToothLabel(tooth, numbering)} details
            </AccordionTrigger>
            <AccordionContent className="px-4 pt-2 pb-4">
              <ToothDetailsTabs
                service={service}
                crownBridge={crownBridge[tooth]}
                implant={implants[tooth]}
                onSaveCrownBridge={(fields) => onSaveCrownBridge(tooth, fields)}
                onSaveImplant={(fields) => onSaveImplant(tooth, fields)}
                saveButton={saveButton}
              />
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
