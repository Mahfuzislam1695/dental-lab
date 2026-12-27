import type { DetailForm, ProductCategory, ProductUnit } from "@/types/product";

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  fixed: "Fixed restoration",
  implant: "Implant",
  removable: "Removable",
  appliance: "Appliance",
};

/** How a price is charged, as shown in the catalogue: "per tooth", "per arch". */
export const UNIT_LABELS: Record<ProductUnit, string> = {
  tooth: "per tooth",
  arch: "per arch",
};

export const DETAIL_FORM_LABELS: Record<DetailForm, string> = {
  crownBridge: "Crown and bridge details",
  implant: "Crown and implant details",
  none: "No detail forms",
};
