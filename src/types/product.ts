export const PRODUCT_CATEGORIES = ["fixed", "implant", "removable", "appliance"] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

/** What one unit of a product covers: a single tooth or a whole arch. */
export const PRODUCT_UNITS = ["tooth", "arch"] as const;

export type ProductUnit = (typeof PRODUCT_UNITS)[number];

/** Which optional per-item detail forms a product offers. */
export const DETAIL_FORMS = ["crownBridge", "implant", "none"] as const;

export type DetailForm = (typeof DETAIL_FORMS)[number];

/** A service the platform sells, with its price per unit. */
export interface Product {
  _id: string;
  /** Stable machine name, e.g. `crown`. Picks the icon and never changes. */
  key: string;
  name: string;
  category: ProductCategory;
  unit: ProductUnit;
  /** Price per unit in cents. */
  unitPrice: number;
  /** Working days the service lab needs at standard priority. */
  turnaroundDays: number;
  detailForm: DetailForm;
  /** Inactive products stay on old orders but cannot be ordered. */
  active: boolean;
  createdAt: string;
}
