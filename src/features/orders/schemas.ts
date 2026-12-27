import { z } from "zod";

import { isArchCode, isToothCode } from "@/lib/teeth";
import {
  FILE_KINDS,
  ORDER_PRIORITIES,
  ORDER_STATUSES,
  PAYOUT_STATUSES,
  SHIPPING_METHODS,
} from "@/types/order";

const text = z.string().optional();
const yesNo = z.enum(["yes", "no"]).optional();
const textList = z.array(z.string()).optional();

/** A tooth number or an arch code. */
const targetCode = z
  .number()
  .int()
  .refine((code) => isToothCode(code) || isArchCode(code), "Unknown tooth or arch");

/** What the client sends for one tooth or arch; names and prices are looked up from the catalogue. */
export const serviceDraftSchema = z.object({
  teethName: targetCode,
  productId: z.string().min(1),
  serviceType: z.string(),
  brand_type: z.string(),
  note: z.string(),
});

export type ServiceDraft = z.infer<typeof serviceDraftSchema>;

export const crownBridgeDetailSchema = z.object({
  index: z.number().int(),
  teethName: z.number().int(),
  restorationType: text,
  brand_type: text,
  note: text,
  occlusion: text,
  contact: text,
  ofFoils: text,
  comments: text,
  marginAdaptation: text,
  labialMargin: text,
  ponticDesign: text,
  contacts: text,
  stampShade: text,
  bodyShade: text,
  chroma: text,
  cValue: text,
  translucency: text,
  characterization: text,
  surfaceAnatomy: text,
  halo: text,
  imagingmm: text,
  lvi: text,
  rl: text,
  mm: text,
  mm1: text,
  shiftMidline: yesNo,
  prepMatrix: yesNo,
  tempMatrix: yesNo,
  incisalMatrix: yesNo,
  biteMatrix: yesNo,
  openingVertical: yesNo,
  openingVerticalMm: text,
  LengthOfCentralsMm: text,
  preMm: text,
  post: text,
  articulatorDesired: text,
  imagingBeforeOption: textList,
  diagnosticOption: textList,
  articulatorOption: textList,
  incisalEmbrasureOption: textList,
});

export const dentalImplantDetailSchema = z.object({
  index: z.number().int(),
  teethName: z.number().int(),
  implant: text,
  specifyImplant: text,
  restoration: text,
  products: text,
  denture: text,
  fixedImplant: text,
  attachment: text,
  fixedRemovable: text,
  customAbutment: text,
  facial: text,
  mesial: text,
  lingual: text,
  distal: text,
  abutmentMarginDesign: text,
  abutmentEmergency: text,
  typeOf: text,
  detailsOf: text,
  additional: text,
  procedure: text,
  teeth: text,
  tissue: text,
  implantsAndPontics: text,
});

export const orderFileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  size: z.number().nonnegative(),
  type: z.string(),
  kind: z.enum(FILE_KINDS),
  url: z.string().optional(),
});

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Due date is required");

export const orderDraftSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  dentistId: z.string().min(1, "Dentist is required"),
  prescriptionComments: z.string(),
  /** `_id` of the chosen lab specification, or an empty string. */
  labSpecificationId: z.string(),
  files: z.array(orderFileSchema),
  dueDate: dateKey,
  priority: z.enum(ORDER_PRIORITIES),
  shippingMethod: z.enum(SHIPPING_METHODS),
  serviceDetails: z.array(serviceDraftSchema).min(1, "please add at least one service"),
  crownAndBridged: z.array(crownBridgeDetailSchema),
  dentalImplant: z.array(dentalImplantDetailSchema),
});

export type OrderDraft = z.infer<typeof orderDraftSchema>;

export const updateOrderDetailsSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  dentistId: z.string().min(1, "Dentist is required"),
  crownAndBridged: z.array(crownBridgeDetailSchema),
  dentalImplant: z.array(dentalImplantDetailSchema),
});

export type UpdateOrderDetailsInput = z.infer<typeof updateOrderDetailsSchema>;

/** A status change; courier deliveries also say how the parcel travels. */
export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  carrier: z.string().trim().optional(),
  trackingNumber: z.string().trim().optional(),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const cancelOrderSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Reason is required")
    .min(3, "Reason must be at least 3 characters"),
});

export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;

export const payoutStatusSchema = z.enum(PAYOUT_STATUSES);
