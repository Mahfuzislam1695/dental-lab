"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import {
  PrescriptionFields,
  type PrescriptionValues,
} from "@/components/order-forms/prescription-fields";
import { SectionDivider } from "@/components/order-forms/section-divider";
import { TeethDetailsEditor } from "@/components/order-forms/teeth-details-editor";
import { GradientButton } from "@/components/shared/gradient-button";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCurrentUser } from "@/features/auth/session-context";
import { toDetailList, toDetailRecord } from "@/features/orders/detail-fields";
import { useUpdateOrderDetailsMutation } from "@/features/orders/queries";
import { updateOrderDetailsSchema } from "@/features/orders/schemas";
import { getLabId } from "@/lib/roles";
import type { Order } from "@/types/order";

import { FileList } from "./file-list";
import { ServiceList } from "./service-list";

/**
 * The per-tooth panels contain forms of their own, so the prescription form
 * cannot wrap them. Its submit button is tied to it by id.
 */
const FORM_ID = "order-edit-form";

const prescriptionSchema = updateOrderDetailsSchema.pick({ patientId: true, dentistId: true });

const saveButton = <GradientButton type="submit">Save details</GradientButton>;

/**
 * Edits the dentist, patient and per-tooth details of a placed order. Details
 * saved in a tooth panel are kept here until "Update" sends everything.
 */
export function OrderEditForm({ order }: { order: Order }) {
  const user = useCurrentUser();
  const [crownBridge, setCrownBridge] = useState(() => toDetailRecord(order.crownAndBridged));
  const [implants, setImplants] = useState(() => toDetailRecord(order.dentalImplant));
  const updateDetails = useUpdateOrderDetailsMutation(order.orderId);
  // Platform staff editing a lab's order pick from that lab's patients and dentists.
  const recordsLabId = order.labId === getLabId(user) ? undefined : order.labId;

  const form = useForm<PrescriptionValues>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: { patientId: order.patientId, dentistId: order.dentistId },
  });

  const onSubmit = (prescription: PrescriptionValues) => {
    updateDetails.mutate(
      {
        ...prescription,
        crownAndBridged: toDetailList(order.serviceDetails, crownBridge),
        dentalImplant: toDetailList(order.serviceDetails, implants),
      },
      {
        onSuccess: () => toast.success("Order updated"),
        onError: () => toast.error("Couldn't update your order"),
      }
    );
  };

  return (
    <div className="text-left">
      <FormProvider {...form}>
        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <PrescriptionFields labId={recordsLabId} />
        </form>
      </FormProvider>

      <div className="my-4">
        <FileList files={order.files} />
      </div>
      <ServiceList services={order.serviceDetails} />
      <SectionDivider className="mt-4 mb-2" />

      <TeethDetailsEditor
        services={order.serviceDetails}
        crownBridge={crownBridge}
        implants={implants}
        onSaveCrownBridge={(tooth, fields) =>
          setCrownBridge((saved) => ({ ...saved, [tooth]: fields }))
        }
        onSaveImplant={(tooth, fields) => setImplants((saved) => ({ ...saved, [tooth]: fields }))}
        saveButton={saveButton}
      />
      <SectionDivider className="mt-4 mb-2" />

      <Button
        type="submit"
        form={FORM_ID}
        size="lg"
        disabled={updateDetails.isPending}
        className="mt-4 px-4 uppercase"
      >
        {updateDetails.isPending && <Spinner />}
        Update
      </Button>
    </div>
  );
}
