import type { DetailForm } from "./product";
import type { UserRole } from "./user";

export const ORDER_STATUSES = [
  "ASSIGNED",
  "IN PROCESS",
  "PENDING",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_PRIORITIES = ["standard", "rush"] as const;

export type OrderPriority = (typeof ORDER_PRIORITIES)[number];

export const SHIPPING_METHODS = ["courier", "pickup", "digital"] as const;

export type ShippingMethod = (typeof SHIPPING_METHODS)[number];

export type YesNo = "yes" | "no";

/** Dentist and patient as they were named when the order was placed or last edited. */
export interface PrescriptionDetails {
  doctorName: string;
  patientFirstName: string;
  patientLastName: string;
}

/** What is ordered for one tooth or one arch. */
export interface ServiceDetail {
  /** ISO 3950 code: a tooth (11 to 48) or an arch (1 upper, 2 lower). */
  teethName: number;
  productId: string;
  /** Product key when ordered, e.g. `crown`. Picks the icon. */
  serviceName: string;
  /** Product name when ordered. */
  productName: string;
  /** Price per unit in cents when ordered. */
  unitPrice: number;
  detailForm: DetailForm;
  /** Restoration type; empty for products without one. */
  serviceType: string;
  /** Brand or material; empty for products without one. */
  brand_type: string;
  note: string;
}

export interface CrownBridgeDetail {
  index: number;
  teethName: number;
  restorationType?: string;
  brand_type?: string;
  note?: string;
  occlusion?: string;
  contact?: string;
  ofFoils?: string;
  comments?: string;
  marginAdaptation?: string;
  labialMargin?: string;
  ponticDesign?: string;
  contacts?: string;
  stampShade?: string;
  bodyShade?: string;
  chroma?: string;
  cValue?: string;
  translucency?: string;
  characterization?: string;
  surfaceAnatomy?: string;
  halo?: string;
  imagingmm?: string;
  lvi?: string;
  rl?: string;
  mm?: string;
  mm1?: string;
  shiftMidline?: YesNo;
  prepMatrix?: YesNo;
  tempMatrix?: YesNo;
  incisalMatrix?: YesNo;
  biteMatrix?: YesNo;
  openingVertical?: YesNo;
  openingVerticalMm?: string;
  LengthOfCentralsMm?: string;
  preMm?: string;
  post?: string;
  articulatorDesired?: string;
  imagingBeforeOption?: string[];
  diagnosticOption?: string[];
  articulatorOption?: string[];
  incisalEmbrasureOption?: string[];
}

export interface DentalImplantDetail {
  index: number;
  teethName: number;
  implant?: string;
  specifyImplant?: string;
  restoration?: string;
  products?: string;
  denture?: string;
  fixedImplant?: string;
  attachment?: string;
  fixedRemovable?: string;
  customAbutment?: string;
  facial?: string;
  mesial?: string;
  lingual?: string;
  distal?: string;
  abutmentMarginDesign?: string;
  abutmentEmergency?: string;
  typeOf?: string;
  detailsOf?: string;
  additional?: string;
  procedure?: string;
  teeth?: string;
  tissue?: string;
  implantsAndPontics?: string;
}

/** Editable fields of a crown/bridge detail, without its tooth key. */
export type CrownBridgeFields = Omit<CrownBridgeDetail, "index" | "teethName">;

/** Editable fields of an implant detail, without its tooth key. */
export type DentalImplantFields = Omit<DentalImplantDetail, "index" | "teethName">;

export interface PaymentInfo {
  /** Sum of the ordered services in cents. */
  subtotal: number;
  /** Rush surcharge in cents; 0 at standard priority. */
  rushFee: number;
  /** Amount charged in cents. */
  amount: number;
  currency: string;
  email: string;
  last4: string;
  transactionId: string;
  paidAt: string;
  refundId: string | null;
  refundedAt: string | null;
}

export const PAYOUT_STATUSES = ["unpaid", "paid"] as const;

export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

/** Whether the service lab has been paid for a completed order. */
export interface PayoutInfo {
  status: PayoutStatus;
  paidAt: string | null;
}

export interface Shipping {
  method: ShippingMethod;
  carrier: string;
  trackingNumber: string;
  shippedAt: string | null;
}

/** Result of the malware scan every upload goes through before it can be opened. */
export const FILE_SCAN_STATUSES = ["pending", "clean", "rejected"] as const;
export type FileScanStatus = (typeof FILE_SCAN_STATUSES)[number];

export const FILE_KINDS = ["prescription", "scan", "photo", "other"] as const;

export type FileKind = (typeof FILE_KINDS)[number];

/** A file attached to an order or a message. The bytes live in file storage. */
export interface OrderFile {
  /** Key of the stored file. */
  id: string;
  name: string;
  /** Size in bytes. */
  size: number;
  /** MIME type; empty when the browser could not tell. */
  type: string;
  kind: FileKind;
  /** Set for files served from a fixed address instead of file storage. */
  url?: string;
  /** Scan result; absent on files stored before scanning existed, which count as clean. */
  scan?: FileScanStatus;
}

export interface Order {
  _id: string;
  /** Human readable order number used in URLs. */
  orderId: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  /** `_id` of the user who created the order. */
  userId: string;
  /** Role of the creator at the time of ordering. */
  userName: UserRole;
  /** `_id` of the client lab that owns the order. */
  labId: string;
  /** `_id` of the service lab the order is assigned to. */
  serviceId: string;
  /** Empty for service labs, who never see who the patient is. */
  patientId: string;
  /** Empty for service labs. */
  dentistId: string;
  prescriptionDetails: PrescriptionDetails;
  prescriptionComments: string;
  /** Title of the chosen lab specification, empty when none. */
  labSpecification: string;
  labDescription: string;
  files: OrderFile[];
  /** Day the client lab needs the work back, `yyyy-MM-dd`. */
  dueDate: string;
  priority: OrderPriority;
  shipping: Shipping;
  paymentInfo: PaymentInfo;
  payout: PayoutInfo;
  deliveredAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string;
  /** Order number of the order this one remakes free of charge; `null` for a normal order. */
  remakeOf: number | null;
  /** Why the remake was asked for; empty for a normal order. */
  remakeReason: string;
  serviceDetails: ServiceDetail[];
  crownAndBridged: CrownBridgeDetail[];
  dentalImplant: DentalImplantDetail[];
}
