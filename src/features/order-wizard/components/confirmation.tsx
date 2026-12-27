"use client";

import { Fragment } from "react";
import { useShallow } from "zustand/react/shallow";

import { hasDetailForms } from "@/components/order-forms/teeth-details-editor";
import { useToothNumbering } from "@/hooks/use-tooth-numbering";
import { formatToothLabel } from "@/lib/teeth";

import { useOrderWizardStore } from "../store";
import { ConfirmationRow } from "./confirmation-row";

/** Shows, tooth by tooth, which optional detail forms were saved. */
export function Confirmation() {
  const numbering = useToothNumbering();
  const { services, crownBridge, implants } = useOrderWizardStore(
    useShallow((state) => ({
      services: state.services,
      crownBridge: state.crownBridge,
      implants: state.implants,
    }))
  );

  return (
    <ul aria-label="Saved details" className="mt-4 rounded-lg border-2 border-azure-line p-4">
      {services.filter(hasDetailForms).map(({ teethName, detailForm }) => {
        const target = formatToothLabel(teethName, numbering);
        return (
          <Fragment key={teethName}>
            {detailForm === "implant" && (
              <ConfirmationRow target={target} kind="implant" saved={teethName in implants} />
            )}
            <ConfirmationRow target={target} kind="crown" saved={teethName in crownBridge} />
          </Fragment>
        );
      })}
    </ul>
  );
}
