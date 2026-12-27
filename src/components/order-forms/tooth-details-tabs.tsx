"use client";

import { toast } from "sonner";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasDetails, toCrownBridgeFields, toImplantFields } from "@/features/orders/detail-fields";
import type { CrownBridgeFields, DentalImplantFields, ServiceDetail } from "@/types/order";

import { CrownBridgeForm } from "./crown-bridge/crown-bridge-form";
import type { CrownBridgeFormValues } from "./crown-bridge-values";
import { ImplantForm } from "./implant/implant-form";
import type { ImplantFormValues } from "./implant-values";

const NOTHING_ENTERED_MESSAGE = "Fill in at least one detail before saving";

interface ToothDetailsTabsProps {
  service: ServiceDetail;
  crownBridge: CrownBridgeFields | undefined;
  implant: DentalImplantFields | undefined;
  onSaveCrownBridge: (fields: CrownBridgeFields) => void;
  onSaveImplant: (fields: DentalImplantFields) => void;
  /** The submit button rendered at the end of each detail form. */
  saveButton: React.ReactNode;
}

/** The optional detail forms of one tooth: crown and bridge, plus implant for implants. */
export function ToothDetailsTabs({
  service,
  crownBridge,
  implant,
  onSaveCrownBridge,
  onSaveImplant,
  saveButton,
}: ToothDetailsTabsProps) {
  const handleCrownBridgeSave = (values: CrownBridgeFormValues) => {
    const fields = toCrownBridgeFields(values);
    if (!hasDetails(fields)) {
      toast.error(NOTHING_ENTERED_MESSAGE);
      return;
    }
    onSaveCrownBridge(fields);
    toast.success("Crown and bridge details saved");
  };

  const handleImplantSave = (values: ImplantFormValues) => {
    const fields = toImplantFields(values);
    if (!hasDetails(fields)) {
      toast.error(NOTHING_ENTERED_MESSAGE);
      return;
    }
    onSaveImplant(fields);
    toast.success("Implant details saved");
  };

  return (
    <Tabs defaultValue="crown" className="gap-0">
      <TabsList variant="line" className="w-full justify-start border-b">
        <TabsTrigger value="crown" className="flex-none px-4 uppercase">
          Crown and bridges
        </TabsTrigger>
        {service.detailForm === "implant" && (
          <TabsTrigger value="implant" className="flex-none px-4 uppercase">
            Dental implant
          </TabsTrigger>
        )}
      </TabsList>
      <TabsContent value="crown" className="p-6">
        <CrownBridgeForm
          defaultValues={crownBridge}
          onSave={handleCrownBridgeSave}
          actions={saveButton}
        />
      </TabsContent>
      {service.detailForm === "implant" && (
        <TabsContent value="implant" className="p-6">
          <ImplantForm defaultValues={implant} onSave={handleImplantSave} actions={saveButton} />
        </TabsContent>
      )}
    </Tabs>
  );
}
