"use client";

import { useState } from "react";

import {
  detailPanelItemClass,
  detailPanelTriggerClass,
} from "@/components/order-forms/detail-panel";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useToothNumbering } from "@/hooks/use-tooth-numbering";
import { formatToothLabel } from "@/lib/teeth";
import type { Order } from "@/types/order";

import { CrownDetails } from "./crown-details";
import { ImplantDetails } from "./implant-details";
import { ToothTiles } from "./tooth-tiles";

type TeethDetailsViewProps = Pick<Order, "serviceDetails" | "crownAndBridged" | "dentalImplant">;

/** The ordered teeth as tiles, with the saved details of the chosen tooth below. */
export function TeethDetailsView({
  serviceDetails,
  crownAndBridged,
  dentalImplant,
}: TeethDetailsViewProps) {
  const numbering = useToothNumbering();
  const [chosenTooth, setChosenTooth] = useState<number>();
  const tooth = chosenTooth ?? serviceDetails[0]?.teethName;
  const crown = crownAndBridged.find((detail) => detail.teethName === tooth);
  const implant = dentalImplant.find((detail) => detail.teethName === tooth);
  const toothLabel = tooth === undefined ? "" : formatToothLabel(tooth, numbering);

  return (
    <section aria-label="Teeth details">
      <ToothTiles services={serviceDetails} selected={tooth} onSelect={setChosenTooth} />
      {/* Keyed by tooth so each tooth starts with its crown details open. */}
      <Accordion key={tooth} defaultValue={["crown"]}>
        {crown && (
          <AccordionItem value="crown" className={detailPanelItemClass}>
            <AccordionTrigger className={detailPanelTriggerClass}>
              {toothLabel} crown details
            </AccordionTrigger>
            <AccordionContent className="px-4 pt-4 pb-4">
              <CrownDetails detail={crown} />
            </AccordionContent>
          </AccordionItem>
        )}
        {implant && (
          <AccordionItem value="implant" className={detailPanelItemClass}>
            <AccordionTrigger className={detailPanelTriggerClass}>
              {toothLabel} implant details
            </AccordionTrigger>
            <AccordionContent className="px-4 pt-4 pb-4">
              <ImplantDetails detail={implant} />
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
    </section>
  );
}
