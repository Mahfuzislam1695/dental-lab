import { addDays } from "date-fns";

import { PLANS } from "@/config/plans";
import { toDateKey } from "@/lib/format";
import { newAccountDefaults } from "@/lib/mock/accounts";
import type { Database } from "@/lib/mock/db";
import { ARCH_CODES } from "@/lib/teeth";
import type { Invoice, PlanId, Subscription } from "@/types/billing";
import type { Dentist } from "@/types/dentist";
import type { Message } from "@/types/message";
import type { Notification } from "@/types/notification";
import type {
  CrownBridgeDetail,
  DentalImplantDetail,
  Order,
  OrderFile,
  OrderStatus,
  ServiceDetail,
} from "@/types/order";
import type { OrderEvent } from "@/types/order-event";
import type { Patient } from "@/types/patient";
import type { Product } from "@/types/product";
import type { Settings } from "@/types/settings";
import type { Specification } from "@/types/specification";
import type { User, UserRole } from "@/types/user";

/** Password shared by every demo account. */
export const DEFAULT_PASSWORD = "123456";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const ID = {
  admin: "65a000000000000000000001",
  employee: "65a000000000000000000002",
  clientLabA: "65a000000000000000000003",
  clientEmployeeA: "65a000000000000000000004",
  clientLabB: "65a000000000000000000005",
  serviceLabA: "65a000000000000000000006",
  serviceEmployeeA: "65a000000000000000000007",
  serviceLabB: "65a000000000000000000008",
  newClientLab: "65a000000000000000000009",
  inactiveUser: "65a00000000000000000000a",
} as const;

/** Accounts offered on the login screen, one per role. */
export const DEMO_ACCOUNTS: { label: string; emailAddress: string }[] = [
  { label: "Admin", emailAddress: "admin@dentallab.com" },
  { label: "Admin employee", emailAddress: "employee@dentallab.com" },
  { label: "Client lab admin", emailAddress: "client@dentallab.com" },
  { label: "Client lab employee", emailAddress: "client.employee@dentallab.com" },
  { label: "Service lab admin", emailAddress: "service@dentallab.com" },
  { label: "Service lab employee", emailAddress: "service.employee@dentallab.com" },
  { label: "New lab (details missing)", emailAddress: "newlab@dentallab.com" },
  { label: "Inactive user", emailAddress: "inactive@dentallab.com" },
];

/** Scan shipped with the app so the 3D viewer has something to show on a fresh install. */
const SAMPLE_SCAN: OrderFile = {
  id: "sample-crown-scan",
  name: "sample-crown-scan.stl",
  size: 252_084,
  type: "model/stl",
  kind: "scan",
  url: "/assets/samples/sample-crown-scan.stl",
};

/** Small deterministic PRNG so every reset produces the same demo data. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `prefix` followed by `value`, zero-padded to the 24 characters of an id. */
function seedId(prefix: string, value: number | string): string {
  return `${prefix}${String(value).padStart(24 - prefix.length, "0")}`;
}

function seedUsers(now: number): User[] {
  const createdAt = new Date(now - 120 * DAY_MS).toISOString();
  // The demo accounts are finished accounts: address confirmed and terms accepted.
  const base = {
    ...newAccountDefaults(false),
    emailVerified: true,
    termsAcceptedAt: createdAt,
    password: DEFAULT_PASSWORD,
    createdAt,
  };
  const address = {
    country: "USA",
    stateName: "California",
    city: "Los Angeles",
    zipCode: "90001",
  };

  return [
    {
      ...base,
      _id: ID.admin,
      userId: 1,
      firstName: "Olivia Admin",
      emailAddress: "admin@dentallab.com",
      contactNumber: "4165550100",
      userRole: "admin",
      country: "Canada",
      stateName: "Ontario",
      city: "Toronto",
      zipCode: "M5H 2N2",
    },
    {
      ...base,
      _id: ID.employee,
      userId: 2,
      firstName: "Ethan Brooks",
      emailAddress: "employee@dentallab.com",
      contactNumber: "4165550101",
      userRole: "employee",
      createId: ID.admin,
    },
    {
      ...base,
      ...address,
      _id: ID.clientLabA,
      userId: 3,
      firstName: "Smile Dental Clinic",
      emailAddress: "client@dentallab.com",
      contactNumber: "2135550110",
      userRole: "clientAdmin",
      lab: true,
    },
    {
      ...base,
      _id: ID.clientEmployeeA,
      userId: 4,
      firstName: "Mia Turner",
      emailAddress: "client.employee@dentallab.com",
      contactNumber: "2135550111",
      userRole: "clientEmployee",
      createId: ID.clientLabA,
    },
    {
      ...base,
      _id: ID.clientLabB,
      userId: 5,
      firstName: "Bright Dental Care",
      emailAddress: "bright@dentallab.com",
      contactNumber: "6045550120",
      userRole: "clientAdmin",
      lab: true,
      country: "Canada",
      stateName: "British Columbia",
      city: "Vancouver",
      zipCode: "V6B 1A1",
    },
    {
      ...base,
      _id: ID.serviceLabA,
      userId: 6,
      firstName: "Precision Dental Lab",
      emailAddress: "service@dentallab.com",
      contactNumber: "3125550130",
      userRole: "serviceAdmin",
      lab: true,
      labCapacity: 40,
      country: "USA",
      stateName: "Illinois",
      city: "Chicago",
      zipCode: "60601",
    },
    {
      ...base,
      _id: ID.serviceEmployeeA,
      userId: 7,
      firstName: "Noah Bennett",
      emailAddress: "service.employee@dentallab.com",
      contactNumber: "3125550131",
      userRole: "serviceEmployee",
      createId: ID.serviceLabA,
    },
    {
      ...base,
      _id: ID.serviceLabB,
      userId: 8,
      firstName: "Crown Masters Lab",
      emailAddress: "crownmasters@dentallab.com",
      contactNumber: "9175550140",
      userRole: "serviceAdmin",
      lab: true,
      labCapacity: 25,
      country: "USA",
      stateName: "New York",
      city: "New York",
      zipCode: "10001",
    },
    {
      ...base,
      _id: ID.newClientLab,
      userId: 9,
      firstName: "Northside Dental",
      emailAddress: "newlab@dentallab.com",
      contactNumber: "7805550150",
      userRole: "clientAdmin",
      lab: true,
    },
    {
      ...base,
      _id: ID.inactiveUser,
      userId: 10,
      firstName: "Liam Foster",
      emailAddress: "inactive@dentallab.com",
      contactNumber: "4165550160",
      userRole: "employee",
      status: "INACTIVE",
      createId: ID.admin,
    },
  ];
}

const PRODUCT_ID = {
  crown: seedId("65f", 1),
  bridge: seedId("65f", 2),
  implant: seedId("65f", 3),
  veneer: seedId("65f", 4),
  inlayOnlay: seedId("65f", 5),
  fullDenture: seedId("65f", 6),
  partialDenture: seedId("65f", 7),
  nightGuard: seedId("65f", 8),
  clearAligner: seedId("65f", 9),
} as const;

function seedProducts(now: number): Product[] {
  const base = { active: true, createdAt: new Date(now - 120 * DAY_MS).toISOString() };
  return [
    {
      ...base,
      _id: PRODUCT_ID.crown,
      key: "crown",
      name: "Crown",
      category: "fixed",
      unit: "tooth",
      unitPrice: 12_000,
      turnaroundDays: 5,
      detailForm: "crownBridge",
    },
    {
      ...base,
      _id: PRODUCT_ID.bridge,
      key: "bridge",
      name: "Bridge",
      category: "fixed",
      unit: "tooth",
      unitPrice: 15_000,
      turnaroundDays: 7,
      detailForm: "crownBridge",
    },
    {
      ...base,
      _id: PRODUCT_ID.implant,
      key: "implant",
      name: "Implant",
      category: "implant",
      unit: "tooth",
      unitPrice: 32_000,
      turnaroundDays: 10,
      detailForm: "implant",
    },
    {
      ...base,
      _id: PRODUCT_ID.veneer,
      key: "veneer",
      name: "Veneer",
      category: "fixed",
      unit: "tooth",
      unitPrice: 14_000,
      turnaroundDays: 6,
      detailForm: "crownBridge",
    },
    {
      ...base,
      _id: PRODUCT_ID.inlayOnlay,
      key: "inlay-onlay",
      name: "Inlay / Onlay",
      category: "fixed",
      unit: "tooth",
      unitPrice: 11_000,
      turnaroundDays: 5,
      detailForm: "crownBridge",
    },
    {
      ...base,
      _id: PRODUCT_ID.fullDenture,
      key: "full-denture",
      name: "Full denture",
      category: "removable",
      unit: "arch",
      unitPrice: 45_000,
      turnaroundDays: 12,
      detailForm: "none",
    },
    {
      ...base,
      _id: PRODUCT_ID.partialDenture,
      key: "partial-denture",
      name: "Partial denture",
      category: "removable",
      unit: "arch",
      unitPrice: 38_000,
      turnaroundDays: 10,
      detailForm: "none",
    },
    {
      ...base,
      _id: PRODUCT_ID.nightGuard,
      key: "night-guard",
      name: "Night guard",
      category: "appliance",
      unit: "arch",
      unitPrice: 9_000,
      turnaroundDays: 4,
      detailForm: "none",
    },
    {
      ...base,
      _id: PRODUCT_ID.clearAligner,
      key: "clear-aligner",
      name: "Clear aligner",
      category: "appliance",
      unit: "arch",
      unitPrice: 25_000,
      turnaroundDays: 8,
      detailForm: "none",
    },
  ];
}

const DENTIST_SEEDS: Omit<Dentist, "_id" | "createdAt">[] = [
  {
    labId: ID.clientLabA,
    name: "Dr. Sarah Mitchell",
    clinicName: "Mitchell Family Dentistry",
    contactNumber: "2135550171",
    emailAddress: "sarah.mitchell@example.com",
    licenseNumber: "CA-48213",
  },
  {
    labId: ID.clientLabA,
    name: "Dr. James Carter",
    clinicName: "Carter Dental Group",
    contactNumber: "2135550172",
    emailAddress: "james.carter@example.com",
    licenseNumber: "CA-51907",
  },
  {
    labId: ID.clientLabA,
    name: "Dr. Priya Nair",
    clinicName: "Sunset Smiles",
    contactNumber: "2135550173",
    emailAddress: "",
    licenseNumber: "",
  },
  {
    labId: ID.clientLabB,
    name: "Dr. Daniel Kim",
    clinicName: "Harbour Dental",
    contactNumber: "6045550174",
    emailAddress: "daniel.kim@example.com",
    licenseNumber: "BC-20455",
  },
  {
    labId: ID.clientLabB,
    name: "Dr. Emily Rossi",
    clinicName: "Rossi Orthodontics",
    contactNumber: "6045550175",
    emailAddress: "",
    licenseNumber: "BC-23118",
  },
];

function seedDentists(now: number): Dentist[] {
  const createdAt = new Date(now - 110 * DAY_MS).toISOString();
  return DENTIST_SEEDS.map((dentist, index) => ({
    ...dentist,
    _id: seedId("65b", index + 1),
    createdAt,
  }));
}

type PatientSeed = Pick<Patient, "labId" | "firstName" | "lastName" | "dateOfBirth" | "gender">;

const PATIENT_SEEDS: PatientSeed[] = [
  {
    labId: ID.clientLabA,
    firstName: "Ava",
    lastName: "Thompson",
    dateOfBirth: "1988-03-14",
    gender: "female",
  },
  {
    labId: ID.clientLabA,
    firstName: "Lucas",
    lastName: "Martin",
    dateOfBirth: "1975-11-02",
    gender: "male",
  },
  {
    labId: ID.clientLabA,
    firstName: "Sophia",
    lastName: "Clark",
    dateOfBirth: "1992-07-21",
    gender: "female",
  },
  {
    labId: ID.clientLabA,
    firstName: "Mason",
    lastName: "Lewis",
    dateOfBirth: "1969-01-30",
    gender: "male",
  },
  {
    labId: ID.clientLabA,
    firstName: "Isabella",
    lastName: "Walker",
    dateOfBirth: "",
    gender: "female",
  },
  {
    labId: ID.clientLabA,
    firstName: "Logan",
    lastName: "Hall",
    dateOfBirth: "1981-09-09",
    gender: "male",
  },
  {
    labId: ID.clientLabA,
    firstName: "Amelia",
    lastName: "Young",
    dateOfBirth: "1996-05-17",
    gender: "female",
  },
  { labId: ID.clientLabA, firstName: "Elijah", lastName: "King", dateOfBirth: "", gender: "" },
  {
    labId: ID.clientLabA,
    firstName: "Harper",
    lastName: "Wright",
    dateOfBirth: "1958-12-05",
    gender: "female",
  },
  {
    labId: ID.clientLabB,
    firstName: "Benjamin",
    lastName: "Scott",
    dateOfBirth: "1984-02-11",
    gender: "male",
  },
  {
    labId: ID.clientLabB,
    firstName: "Evelyn",
    lastName: "Green",
    dateOfBirth: "1990-10-28",
    gender: "female",
  },
  { labId: ID.clientLabB, firstName: "Henry", lastName: "Adams", dateOfBirth: "", gender: "male" },
  {
    labId: ID.clientLabB,
    firstName: "Charlotte",
    lastName: "Baker",
    dateOfBirth: "1973-06-19",
    gender: "female",
  },
];

function seedPatients(now: number): Patient[] {
  const createdAt = new Date(now - 110 * DAY_MS).toISOString();
  return PATIENT_SEEDS.map((patient, index) => ({
    ...patient,
    _id: seedId("65c1", index + 1),
    patientNo: index + 1,
    notes: index % 4 === 0 ? "Sensitive to nickel." : "",
    createdAt,
  }));
}

const SUBSCRIPTION_SEEDS: { labId: string; planId: PlanId }[] = [
  { labId: ID.clientLabA, planId: "pro" },
  { labId: ID.clientLabB, planId: "starter" },
  { labId: ID.serviceLabA, planId: "pro" },
  { labId: ID.serviceLabB, planId: "starter" },
  { labId: ID.newClientLab, planId: "starter" },
];

const PRO_MONTHLY_PRICE = 4_900;

function seedBilling(now: number): {
  subscriptions: Subscription[];
  invoices: Invoice[];
  paymentMethods: Database["paymentMethods"];
} {
  const today = new Date(now);
  const periodStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();
  const periodEnd = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0,
    23,
    59,
    59
  ).toISOString();

  const subscriptions: Subscription[] = SUBSCRIPTION_SEEDS.map(({ labId, planId }, index) => ({
    _id: seedId("65c2", index + 1),
    labId,
    planId,
    status: "active",
    pastDueSince: null,
    startedAt: new Date(now - 120 * DAY_MS).toISOString(),
    currentPeriodStart: periodStart,
    currentPeriodEnd: periodEnd,
  }));
  const invoices = subscriptions
    .filter((subscription) => subscription.planId === "pro")
    .map((subscription, index) => ({
      _id: seedId("65c3", index + 1),
      invoiceNo: 5001 + index,
      labId: subscription.labId,
      planId: subscription.planId,
      amount: PRO_MONTHLY_PRICE,
      currency: SETTINGS.currency,
      last4: "4242",
      periodStart,
      periodEnd,
      createdAt: periodStart,
    }));

  // Labs on a paid plan have the card they paid with on file.
  const paymentMethods = invoices.map((invoice) => ({
    labId: invoice.labId,
    brand: "Visa",
    last4: invoice.last4,
    expMonth: 12,
    expYear: 2034,
    updatedAt: periodStart,
    declines: false,
  }));

  return { subscriptions, invoices, paymentMethods };
}

const SETTINGS: Settings = {
  autoCompleteHours: 72,
  rushFeePercent: 25,
  remakeWindowDays: 30,
  currency: "USD",
};

/** What the seeded orders are for. `arch` entries are ordered once per arch. */
type OrderKind = "crown" | "bridge" | "implant" | "veneer" | "nightGuard";

const MATERIAL_PRESETS: Record<
  Exclude<OrderKind, "nightGuard">,
  { serviceType: string; brand_type: string }[]
> = {
  crown: [
    { serviceType: "All ceramic", brand_type: "IPS e.max" },
    { serviceType: "All ceramic", brand_type: "BruxZir" },
    { serviceType: "All metal", brand_type: "Titanium" },
  ],
  bridge: [
    { serviceType: "Porcelain/zirconia fused to metal", brand_type: "Metal Zirconia" },
    { serviceType: "All ceramic", brand_type: "FULL CONTOUR ZIRCONIA" },
  ],
  implant: [
    { serviceType: "All ceramic", brand_type: "ZIRCONIA LAYERED" },
    { serviceType: "Other material type", brand_type: "Post and Core" },
  ],
  veneer: [{ serviceType: "All ceramic", brand_type: "EMAX®" }],
};

const TOOTH_POOL = [11, 12, 13, 14, 15, 16, 21, 22, 24, 26, 31, 34, 36, 41, 44, 46];
const KIND_CYCLE: OrderKind[] = [
  "crown",
  "bridge",
  "implant",
  "crown",
  "implant",
  "veneer",
  "nightGuard",
];
const STATUS_CYCLE: OrderStatus[] = [
  "COMPLETED",
  "COMPLETED",
  "IN PROCESS",
  "ASSIGNED",
  "PENDING",
  "COMPLETED",
  "DELIVERED",
  "IN PROCESS",
  "ASSIGNED",
];
/** One order in the middle of the list was cancelled, so that state is on show too. */
const CANCELLED_INDEX = 13;

function seedSpecifications(now: number): Specification[] {
  const createdAt = new Date(now - 90 * DAY_MS).toISOString();
  const authored = {
    labId: ID.clientLabA,
    userId: ID.clientLabA,
    userName: "clientAdmin",
    createdAt,
  } as const;
  return [
    {
      ...authored,
      _id: "65c000000000000000000001",
      title: "Standard crown protocol",
      description:
        "Light occlusal contact, broad interproximal contacts and a polished lingual collar. Return on the working model.",
    },
    {
      ...authored,
      _id: "65c000000000000000000002",
      title: "Anterior aesthetics",
      description:
        "Match the stump shade photo, add incisal translucency and mild surface texture. Send a bisque try-in first.",
    },
    {
      ...authored,
      _id: "65c000000000000000000003",
      title: "Implant restorations",
      description:
        "Screw-retained wherever the access allows it. Use a titanium base and include a verification jig.",
    },
    {
      _id: "65c000000000000000000004",
      labId: ID.clientLabB,
      userId: ID.clientLabB,
      userName: "clientAdmin",
      createdAt,
      title: "Default lab preferences",
      description: "Slightly open contacts, no metal showing on the buccal side.",
    },
  ];
}

function crownDetail(index: number, service: ServiceDetail): CrownBridgeDetail {
  return {
    index,
    teethName: service.teethName,
    restorationType: service.serviceType,
    brand_type: service.brand_type,
    note: "Please follow the shade photo.",
    occlusion: "Centric contact",
    contact: "POSITIVE CONTACT",
    marginAdaptation: "Exactly to finish line",
    labialMargin: "Porcelain to margin",
    ponticDesign: "Modified ridgelap",
    contacts: "Broad",
    stampShade: "A2",
    bodyShade: "A2",
    chroma: "Medium",
    translucency: "Medium",
    surfaceAnatomy: "Moderate",
    shiftMidline: "no",
    prepMatrix: "yes",
    diagnosticOption: ["Perform wax-up", "Follow imaging"],
    imagingBeforeOption: ["Match existing"],
    articulatorOption: ["Stratos"],
    incisalEmbrasureOption: ["Rounded"],
  };
}

function implantDetail(index: number, service: ServiceDetail): DentalImplantDetail {
  return {
    index,
    teethName: service.teethName,
    implant: "straumann",
    restoration: "Screw-Retained",
    products: "Single tooth",
    customAbutment: "Zirconia with titanium base",
    facial: "1",
    mesial: "0.5",
    lingual: "0.5",
    distal: "0.5",
    abutmentMarginDesign: "Shoulder for all ceramic",
    abutmentEmergency: "Tissue displacement",
    procedure: "Verification jig",
    teeth: "Premium teeth",
    tissue: "Light pink",
    implantsAndPontics: "Light (standard)",
    additional: "Check the screw access before glazing.",
  };
}

interface Participants {
  clientLabId: string;
  clientUserId: string;
  clientRole: UserRole;
  serviceLabId: string;
  serviceUserId: string;
  serviceRole: UserRole;
}

function seedMessages(order: Order, who: Participants, startAt: number): Message[] {
  const scripts: Record<OrderStatus, ("client" | "service")[]> = {
    ASSIGNED: [],
    CANCELLED: [],
    "IN PROCESS": ["service", "client"],
    PENDING: ["service", "client", "service"],
    DELIVERED: ["service", "client", "service"],
    COMPLETED: ["service", "client", "service", "client"],
  };
  const lines = {
    service: [
      "We have started the case. Could you confirm the shade?",
      "Thanks. One more question about the margin design on this tooth.",
      "The case is finished and on its way to you.",
    ],
    client: ["Shade A2 is confirmed, please go ahead.", "Received in good order, thank you."],
  };
  const counters = { service: 0, client: 0 };

  return scripts[order.status].map((side, i) => {
    const text = lines[side][counters[side] % lines[side].length];
    counters[side] += 1;
    return {
      _id: `65d${String(order.orderId).padStart(6, "0")}${String(i).padStart(15, "0")}`,
      orderId: order.orderId,
      sender: side === "client" ? who.clientUserId : who.serviceUserId,
      senderName: side === "client" ? who.clientRole : who.serviceRole,
      message: text,
      createdAt: new Date(startAt + (i + 1) * 5 * HOUR_MS).toISOString(),
    };
  });
}

/** The activity log an order with this status would have built up. */
function seedEvents(order: Order, who: Participants): OrderEvent[] {
  const createdAt = Date.parse(order.createdAt);
  const client = { actorId: who.clientUserId, actorRole: who.clientRole };
  const service = { actorId: who.serviceUserId, actorRole: who.serviceRole };
  const steps: Omit<OrderEvent, "_id" | "orderId">[] = [
    { ...client, type: "created", toStatus: "ASSIGNED", createdAt: order.createdAt },
  ];
  const at = (hours: number) => new Date(createdAt + hours * HOUR_MS).toISOString();
  const move = (
    actor: typeof client,
    fromStatus: OrderStatus,
    toStatus: OrderStatus,
    time: string
  ) => steps.push({ ...actor, type: "status_changed", fromStatus, toStatus, createdAt: time });

  if (order.status === "CANCELLED") {
    steps.push({
      actorId: ID.admin,
      actorRole: "admin",
      type: "cancelled",
      fromStatus: "ASSIGNED",
      toStatus: "CANCELLED",
      note: order.cancelReason,
      createdAt: order.cancelledAt ?? order.updatedAt,
    });
  } else if (order.status !== "ASSIGNED") {
    move(service, "ASSIGNED", "IN PROCESS", at(4));
    if (order.status === "PENDING") move(service, "IN PROCESS", "PENDING", at(16));
    if (order.deliveredAt) {
      const note = `${order.shipping.carrier} ${order.shipping.trackingNumber}`.trim();
      steps.push({
        ...service,
        type: "shipped",
        note: note || undefined,
        createdAt: order.deliveredAt,
      });
      move(service, "IN PROCESS", "DELIVERED", order.deliveredAt);
    }
    if (order.completedAt) move(client, "DELIVERED", "COMPLETED", order.completedAt);
  }

  return steps.map((step, index) => ({
    ...step,
    _id: `65e1${String(order.orderId).padStart(6, "0")}${String(index).padStart(14, "0")}`,
    orderId: order.orderId,
  }));
}

const FIRST_ORDER_ID = 1001;
const ORDER_COUNT = 27;
const CARRIERS = ["FedEx", "UPS", "DHL"];

function seedOrders(
  now: number,
  products: Product[],
  patients: Patient[],
  dentists: Dentist[],
  specifications: Specification[]
): { orders: Order[]; messages: Message[]; orderEvents: OrderEvent[] } {
  const random = createRandom(20240117);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const productOf = (kind: OrderKind): Product => {
    const product = products.find((candidate) => candidate._id === PRODUCT_ID[kind]);
    if (!product) throw new Error(`Seed product missing: ${kind}`);
    return product;
  };

  const orders: Order[] = [];
  const messages: Message[] = [];
  const orderEvents: OrderEvent[] = [];

  for (let i = 0; i < ORDER_COUNT; i++) {
    const orderId = FIRST_ORDER_ID + i;
    const status = i === CANCELLED_INDEX ? "CANCELLED" : STATUS_CYCLE[i % STATUS_CYCLE.length];
    const fromLabA = i % 4 !== 3;
    const who: Participants = {
      clientLabId: fromLabA ? ID.clientLabA : ID.clientLabB,
      clientUserId:
        fromLabA && i % 2 === 0 ? ID.clientEmployeeA : fromLabA ? ID.clientLabA : ID.clientLabB,
      clientRole: fromLabA && i % 2 === 0 ? "clientEmployee" : "clientAdmin",
      serviceLabId: i % 3 === 2 ? ID.serviceLabB : ID.serviceLabA,
      serviceUserId:
        i % 3 === 2 ? ID.serviceLabB : i % 2 === 0 ? ID.serviceEmployeeA : ID.serviceLabA,
      serviceRole: i % 3 !== 2 && i % 2 === 0 ? "serviceEmployee" : "serviceAdmin",
    };

    // Older orders first: completed work is spread over the last few months for the reports.
    const createdAt = now - (ORDER_COUNT - i) * 4 * DAY_MS - Math.floor(random() * 12) * HOUR_MS;
    const workedDays = 1 + Math.floor(random() * 3);

    const kind = KIND_CYCLE[i % KIND_CYCLE.length];
    const product = productOf(kind);
    const targets: number[] = [];
    if (kind === "nightGuard") {
      targets.push(i % 2 === 0 ? ARCH_CODES.upper : ARCH_CODES.lower);
    } else {
      const toothCount = 1 + (i % 3);
      while (targets.length < toothCount) {
        const tooth = pick(TOOTH_POOL);
        if (!targets.includes(tooth)) targets.push(tooth);
      }
    }
    const serviceDetails: ServiceDetail[] = targets.map((teethName) => ({
      teethName,
      productId: product._id,
      serviceName: product.key,
      productName: product.name,
      unitPrice: product.unitPrice,
      detailForm: product.detailForm,
      ...(kind === "nightGuard"
        ? { serviceType: "", brand_type: "" }
        : pick(MATERIAL_PRESETS[kind])),
      note: i % 2 === 0 ? "Handle with care." : "",
    }));

    const priority = i % 5 === 4 ? "rush" : "standard";
    const subtotal = serviceDetails.length * product.unitPrice;
    const rushFee =
      priority === "rush" ? Math.round((subtotal * SETTINGS.rushFeePercent) / 100) : 0;

    const isOpen = status === "ASSIGNED" || status === "IN PROCESS" || status === "PENDING";
    // Open work is due soon (one order is late); finished work was due around its delivery.
    const dueDate = isOpen
      ? toDateKey(addDays(now, i === 2 ? -2 : 2 + (i % 8)))
      : toDateKey(addDays(createdAt, product.turnaroundDays + 3));

    const deliveredAt =
      status === "DELIVERED"
        ? new Date(now - 6 * HOUR_MS).toISOString()
        : status === "COMPLETED"
          ? new Date(createdAt + workedDays * DAY_MS).toISOString()
          : null;
    const completedAt =
      status === "COMPLETED" ? new Date(createdAt + (workedDays + 1) * DAY_MS).toISOString() : null;
    const cancelledAt =
      status === "CANCELLED" ? new Date(createdAt + 3 * HOUR_MS).toISOString() : null;
    const updatedAt =
      completedAt ??
      deliveredAt ??
      cancelledAt ??
      new Date(status === "ASSIGNED" ? createdAt : createdAt + workedDays * DAY_MS).toISOString();

    const shippingMethod = kind === "nightGuard" ? "pickup" : i % 6 === 5 ? "digital" : "courier";
    const shipped = deliveredAt !== null && shippingMethod === "courier";
    const labPatients = patients.filter((patient) => patient.labId === who.clientLabId);
    const labDentists = dentists.filter((dentist) => dentist.labId === who.clientLabId);
    const patient = pick(labPatients);
    const dentist = pick(labDentists);
    const withDetails = i % 2 === 0 && product.detailForm !== "none";
    const specification = fromLabA && i % 3 === 0 ? specifications[i % 3] : undefined;

    const order: Order = {
      _id: `65e${String(orderId).padStart(21, "0")}`,
      orderId,
      status,
      createdAt: new Date(createdAt).toISOString(),
      updatedAt,
      userId: who.clientUserId,
      userName: who.clientRole,
      labId: who.clientLabId,
      serviceId: who.serviceLabId,
      patientId: patient._id,
      dentistId: dentist._id,
      prescriptionDetails: {
        doctorName: dentist.name,
        patientFirstName: patient.firstName,
        patientLastName: patient.lastName,
      },
      prescriptionComments: i % 3 === 0 ? "Patient is sensitive to nickel." : "",
      labSpecification: specification?.title ?? "",
      labDescription: specification?.description ?? "",
      // The two newest crown cases carry the sample scan.
      files: kind === "crown" && i >= ORDER_COUNT - 8 ? [SAMPLE_SCAN] : [],
      dueDate,
      priority,
      shipping: {
        method: shippingMethod,
        carrier: shipped ? CARRIERS[i % CARRIERS.length] : "",
        trackingNumber: shipped ? `TRK${orderId}${String(i * 7919).padStart(6, "0")}` : "",
        shippedAt: deliveredAt,
      },
      paymentInfo: {
        subtotal,
        rushFee,
        amount: subtotal + rushFee,
        currency: SETTINGS.currency,
        email: fromLabA ? "client@dentallab.com" : "bright@dentallab.com",
        last4: "4242",
        transactionId: `pi_mock_seed${orderId}`,
        paidAt: new Date(createdAt).toISOString(),
        refundId: status === "CANCELLED" ? `re_mock_seed${orderId}` : null,
        refundedAt: cancelledAt,
      },
      payout:
        completedAt && i < 12
          ? { status: "paid", paidAt: new Date(Date.parse(completedAt) + 7 * DAY_MS).toISOString() }
          : { status: "unpaid", paidAt: null },
      deliveredAt,
      completedAt,
      cancelledAt,
      cancelReason: status === "CANCELLED" ? "Ordered twice by mistake." : "",
      remakeOf: null,
      remakeReason: "",
      serviceDetails,
      crownAndBridged: withDetails
        ? serviceDetails.map((service, index) => crownDetail(index, service))
        : [],
      dentalImplant:
        withDetails && product.detailForm === "implant"
          ? serviceDetails.map((service, index) => implantDetail(index, service))
          : [],
    };

    orders.push(order);
    messages.push(...seedMessages(order, who, createdAt));
    orderEvents.push(...seedEvents(order, who));
  }

  return { orders, messages, orderEvents };
}

/** A few unread notifications per account, about the newest orders. */
function seedNotifications(orders: Order[], users: User[]): Notification[] {
  const notifications: Notification[] = [];
  const add = (
    userId: string,
    order: Order,
    type: Notification["type"],
    title: string,
    body: string
  ) =>
    notifications.push({
      _id: seedId("65e2", notifications.length + 1),
      userId,
      type,
      orderId: order.orderId,
      title,
      body,
      readAt: null,
      createdAt: order.updatedAt,
    });
  const membersOf = (labId: string) =>
    users.filter((user) => user._id === labId || user.createId === labId);
  const platform = users.filter(
    (user) => user.userRole === "admin" || user.userRole === "employee"
  );

  for (const order of orders.slice(-6)) {
    if (order.status === "ASSIGNED") {
      for (const user of [...membersOf(order.serviceId), ...platform]) {
        add(
          user._id,
          order,
          "order_created",
          `New order #${order.orderId}`,
          `A new order is due on ${order.dueDate}.`
        );
      }
    } else {
      for (const user of [...membersOf(order.labId), ...platform]) {
        add(
          user._id,
          order,
          "status_changed",
          `Order #${order.orderId} is now ${order.status}`,
          `The status changed to ${order.status}.`
        );
      }
    }
  }
  return notifications;
}

/** Builds the demo database. Dates are relative to the moment of seeding. */
export function createSeed(): Database {
  const now = Date.now();
  const users = seedUsers(now);
  const products = seedProducts(now);
  const patients = seedPatients(now);
  const dentists = seedDentists(now);
  const specifications = seedSpecifications(now);
  const { orders, messages, orderEvents } = seedOrders(
    now,
    products,
    patients,
    dentists,
    specifications
  );
  const { subscriptions, invoices, paymentMethods } = seedBilling(now);

  return {
    users,
    orders,
    messages,
    specifications,
    products,
    patients,
    dentists,
    orderEvents,
    notifications: seedNotifications(orders, users),
    subscriptions,
    invoices,
    resetTokens: [],
    invitations: [],
    emailTokens: [],
    sessions: [],
    auditLogs: [],
    plans: PLANS.map((plan) => ({ ...plan })),
    paymentMethods,
    contactMessages: [],
    newsletter: [],
    settings: SETTINGS,
    counters: {
      orderId: FIRST_ORDER_ID + ORDER_COUNT,
      userId: users.length + 1,
      patientNo: patients.length + 1,
      invoiceNo: 5001 + invoices.length,
    },
  };
}
