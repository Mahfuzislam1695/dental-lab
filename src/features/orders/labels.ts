import type { FileKind, OrderPriority, ShippingMethod } from "@/types/order";

export const PRIORITY_LABELS: Record<OrderPriority, string> = {
  standard: "Standard",
  rush: "Rush",
};

export const SHIPPING_METHOD_LABELS: Record<ShippingMethod, string> = {
  courier: "Courier",
  pickup: "Pickup",
  digital: "Digital delivery",
};

export const FILE_KIND_LABELS: Record<FileKind, string> = {
  prescription: "Prescription",
  scan: "3D scans",
  photo: "Photos",
  other: "Other files",
};
