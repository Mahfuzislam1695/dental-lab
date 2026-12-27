"use client";

import { parseISO } from "date-fns";

import { useCurrentUser } from "@/features/auth/session-context";
import { SHIPPING_METHOD_LABELS } from "@/features/orders/labels";
import { formatDate } from "@/lib/format";
import { canSeePatient } from "@/lib/roles";
import type { Order } from "@/types/order";

import { DocumentFields, type DocumentField } from "./document-fields";
import { DocumentHeader } from "./document-header";
import { DocumentSection } from "./document-section";
import { PRIORITY_LABELS } from "./labels";
import { SignatureBlock } from "./signature-block";
import { TicketServicesTable } from "./ticket-services-table";

/** Service labs know a case by its order number only. */
function getCaseFields(order: Order, showPatient: boolean): DocumentField[] {
  if (!showPatient) return [{ label: "Case", value: `Order #${order.orderId}` }];
  const { doctorName, patientFirstName, patientLastName } = order.prescriptionDetails;
  return [
    { label: "Dentist", value: doctorName },
    { label: "Patient", value: `${patientFirstName} ${patientLastName}`.trim() },
  ];
}

/** The sheet that travels with a case through the lab. */
export function WorkTicket({ order }: { order: Order }) {
  const user = useCurrentUser();
  const isRush = order.priority === "rush";

  const fields: DocumentField[] = [
    { label: "Status", value: order.status },
    {
      label: "Priority",
      value: isRush ? (
        <strong className="font-extrabold">{PRIORITY_LABELS.rush}</strong>
      ) : (
        PRIORITY_LABELS.standard
      ),
    },
    // Due dates are calendar days; parsed as local so the day never shifts.
    { label: "Due date", value: formatDate(parseISO(order.dueDate)) },
    { label: "Created", value: formatDate(order.createdAt) },
    { label: "Shipping method", value: SHIPPING_METHOD_LABELS[order.shipping.method] },
    ...getCaseFields(order, canSeePatient(user.userRole)),
  ];

  return (
    <>
      <DocumentHeader title="Work ticket" orderId={order.orderId}>
        {isRush && (
          <p className="border-2 border-strong px-3 py-0.5 text-base font-extrabold tracking-widest">
            {PRIORITY_LABELS.rush}
          </p>
        )}
      </DocumentHeader>

      <DocumentFields fields={fields} />

      <DocumentSection title="Comments">
        <p className="wrap-anywhere whitespace-pre-line">{order.prescriptionComments || "None"}</p>
      </DocumentSection>

      <DocumentSection title="Lab specification">
        {order.labSpecification ? (
          <>
            <p className="font-semibold wrap-anywhere">{order.labSpecification}</p>
            {order.labDescription && (
              <p className="wrap-anywhere whitespace-pre-line">{order.labDescription}</p>
            )}
          </>
        ) : (
          <p>None</p>
        )}
      </DocumentSection>

      <DocumentSection title="Services">
        <TicketServicesTable
          services={order.serviceDetails}
          toothNumbering={user.preferences.toothNumbering}
        />
      </DocumentSection>

      <DocumentSection title="Attached files">
        {order.files.length > 0 ? (
          <ul className="list-inside list-disc">
            {order.files.map((file) => (
              <li key={file.id} className="wrap-anywhere">
                {file.name}
              </li>
            ))}
          </ul>
        ) : (
          <p>No files attached</p>
        )}
      </DocumentSection>

      <SignatureBlock />
    </>
  );
}
