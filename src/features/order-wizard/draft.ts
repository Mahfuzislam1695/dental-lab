import { toDetailList } from "@/features/orders/detail-fields";
import type { OrderDraft } from "@/features/orders/schemas";
import type {
  CrownBridgeFields,
  DentalImplantFields,
  OrderFile,
  ServiceDetail,
} from "@/types/order";

import type { OrderFormValues } from "./schemas";

interface DraftSource {
  form: OrderFormValues;
  files: OrderFile[];
  services: ServiceDetail[];
  crownBridge: Record<number, CrownBridgeFields>;
  implants: Record<number, DentalImplantFields>;
}

/**
 * The order payload for everything gathered by the wizard. Product names and
 * prices are left out on purpose: the data layer looks them up itself.
 */
export function buildOrderDraft({
  form,
  files,
  services,
  crownBridge,
  implants,
}: DraftSource): OrderDraft {
  return {
    ...form,
    files,
    serviceDetails: services.map(({ teethName, productId, serviceType, brand_type, note }) => ({
      teethName,
      productId,
      serviceType,
      brand_type,
      note,
    })),
    crownAndBridged: toDetailList(services, crownBridge),
    dentalImplant: toDetailList(services, implants),
  };
}
