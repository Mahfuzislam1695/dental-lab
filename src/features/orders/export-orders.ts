import { toCsv, type CsvColumn } from "@/lib/csv";
import { formatDate, fromCents } from "@/lib/format";
import type { Order } from "@/types/order";

import { getPatientName } from "./filter-orders";
import { PRIORITY_LABELS, SHIPPING_METHOD_LABELS } from "./labels";

interface ExportOptions {
  /** False for service labs: patient, dentist and amounts are left out. */
  includePrivate: boolean;
}

/** The orders list as a spreadsheet, with the columns the signed-in role may see. */
export function ordersToCsv(orders: readonly Order[], { includePrivate }: ExportOptions): string {
  const columns: CsvColumn<Order>[] = [
    { header: "Order ID", value: (order) => order.orderId },
    { header: "Status", value: (order) => order.status },
    { header: "Priority", value: (order) => PRIORITY_LABELS[order.priority] },
    { header: "Ordered", value: (order) => formatDate(order.createdAt) },
    { header: "Due date", value: (order) => order.dueDate },
    { header: "Shipping", value: (order) => SHIPPING_METHOD_LABELS[order.shipping.method] },
    {
      header: "Services",
      value: (order) =>
        [...new Set(order.serviceDetails.map((service) => service.productName))].join("; "),
    },
    { header: "Units", value: (order) => order.serviceDetails.length },
  ];

  if (includePrivate) {
    columns.push(
      { header: "Patient", value: getPatientName },
      { header: "Dentist", value: (order) => order.prescriptionDetails.doctorName },
      { header: "Amount", value: (order) => fromCents(order.paymentInfo.amount) },
      { header: "Currency", value: (order) => order.paymentInfo.currency }
    );
  }

  return toCsv(orders, columns);
}
