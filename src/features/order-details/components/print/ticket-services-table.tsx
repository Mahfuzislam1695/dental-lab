import { formatToothLabel } from "@/lib/teeth";
import type { ServiceDetail } from "@/types/order";
import type { ToothNumbering } from "@/types/user";

import { BLANK } from "./labels";

interface TicketServicesTableProps {
  services: ServiceDetail[];
  /** The reader's tooth numbering system. */
  toothNumbering: ToothNumbering;
}

const cellClass = "border border-strong/40 px-2 py-1.5 align-top wrap-anywhere";

/** What has to be made, one row per tooth or arch. */
export function TicketServicesTable({ services, toothNumbering }: TicketServicesTableProps) {
  if (services.length === 0) return <p>No services on this order.</p>;

  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr>
          {["Tooth / arch", "Product", "Restoration type", "Brand", "Note"].map((heading) => (
            <th key={heading} scope="col" className={`${cellClass} font-semibold`}>
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {services.map((service, index) => (
          <tr
            key={`${service.teethName}-${service.productId}-${index}`}
            className="break-inside-avoid"
          >
            <td className={`${cellClass} font-semibold whitespace-nowrap`}>
              {formatToothLabel(service.teethName, toothNumbering)}
            </td>
            <td className={cellClass}>{service.productName}</td>
            <td className={cellClass}>{service.serviceType || BLANK}</td>
            <td className={cellClass}>{service.brand_type || BLANK}</td>
            <td className={cellClass}>{service.note || BLANK}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
