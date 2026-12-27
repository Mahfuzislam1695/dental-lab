"use client";

import { useShallow } from "zustand/react/shallow";

import { TeethDetailsEditor } from "@/components/order-forms/teeth-details-editor";
import { SolidButton } from "@/components/shared/solid-button";

import { useOrderWizardStore } from "../store";

const saveButton = <SolidButton type="submit">Save details</SolidButton>;

/** The per-tooth detail forms of the order being placed, backed by the wizard store. */
export function TeethDetails() {
  const { services, crownBridge, implants, saveCrownBridge, saveImplant } = useOrderWizardStore(
    useShallow((state) => ({
      services: state.services,
      crownBridge: state.crownBridge,
      implants: state.implants,
      saveCrownBridge: state.saveCrownBridge,
      saveImplant: state.saveImplant,
    }))
  );

  return (
    <TeethDetailsEditor
      services={services}
      crownBridge={crownBridge}
      implants={implants}
      onSaveCrownBridge={saveCrownBridge}
      onSaveImplant={saveImplant}
      saveButton={saveButton}
    />
  );
}
