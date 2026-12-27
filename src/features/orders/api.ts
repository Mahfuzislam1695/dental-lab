import { assertOrderAllowed } from "@/features/billing/limits";
import { pickServiceLab } from "@/features/labs/api";
import {
  getAllowedStatuses,
  getAutoCompleteAt,
} from "@/features/order-details/status/order-status";
import { ApiError } from "@/lib/api-error";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { notifyOrderParties, recordEvent } from "@/lib/mock/order-log";
import {
  canPlaceOrders,
  canSeePatient,
  getLabId,
  isClientRole,
  isPlatformRole,
  isServiceRole,
} from "@/lib/roles";
import { isArchCode } from "@/lib/teeth";
import type { Dentist } from "@/types/dentist";
import type {
  Order,
  PaymentInfo,
  PayoutStatus,
  PrescriptionDetails,
  ServiceDetail,
} from "@/types/order";
import type { OrderEvent } from "@/types/order-event";
import type { Patient } from "@/types/patient";
import type { User } from "@/types/user";

import { getEarliestDueDate, getTurnaroundDays } from "./due-date";
import { getOrderQuote, type OrderQuote } from "./pricing";
import {
  cancelOrderSchema,
  orderDraftSchema,
  payoutStatusSchema,
  updateOrderDetailsSchema,
  updateOrderStatusSchema,
  type CancelOrderInput,
  type OrderDraft,
  type ServiceDraft,
  type UpdateOrderDetailsInput,
  type UpdateOrderStatusInput,
} from "./schemas";

const UNAUTHORIZED = () => new ApiError("UNAUTHORIZED", "You are not authorized");

/**
 * Orders a user may see: platform staff see everything, client labs their own
 * orders, service labs the orders assigned to them.
 */
function visibleOrders(db: Database, user: User): Order[] {
  const labId = getLabId(user);
  if (isClientRole(user.userRole)) return db.orders.filter((order) => order.labId === labId);
  if (isServiceRole(user.userRole)) return db.orders.filter((order) => order.serviceId === labId);
  return db.orders;
}

/** The stored order, for checks and changes inside the data layer. Never hand it to the UI. */
export function findVisibleOrder(db: Database, user: User, orderId: number): Order {
  const order = visibleOrders(db, user).find((candidate) => candidate.orderId === orderId);
  if (!order) throw new ApiError("NOT_FOUND", "Order not found");
  return order;
}

const HIDDEN_PRESCRIPTION: PrescriptionDetails = {
  doctorName: "",
  patientFirstName: "",
  patientLastName: "",
};

/**
 * An order as the given user may read it. Service labs work from the order
 * number: who the patient is and what the client paid never reach them.
 */
function toVisibleOrder(order: Order, user: User): Order {
  if (canSeePatient(user.userRole)) return order;
  return {
    ...order,
    patientId: "",
    dentistId: "",
    prescriptionDetails: HIDDEN_PRESCRIPTION,
    paymentInfo: {
      ...order.paymentInfo,
      subtotal: 0,
      rushFee: 0,
      amount: 0,
      email: "",
      last4: "",
      transactionId: "",
      refundId: null,
    },
    serviceDetails: order.serviceDetails.map((service) => ({ ...service, unitPrice: 0 })),
  };
}

/**
 * Completes delivered orders whose review window has passed. A server would
 * run this as a scheduled job; here it runs whenever orders are read, and
 * before every change, so a stale page cannot act on an order that is over.
 */
function completeDueOrders(db: Database, now: Date): boolean {
  let changed = false;
  for (const order of db.orders) {
    if (order.status !== "DELIVERED" || !order.deliveredAt) continue;
    const dueAt = getAutoCompleteAt(order.deliveredAt, db.settings.autoCompleteHours);
    if (dueAt > now) continue;

    order.status = "COMPLETED";
    order.completedAt = dueAt.toISOString();
    order.updatedAt = dueAt.toISOString();
    recordEvent(db, order, "auto_completed", null, {
      fromStatus: "DELIVERED",
      toStatus: "COMPLETED",
    });
    notifyOrderParties(db, order, null, {
      type: "status_changed",
      title: `Order #${order.orderId} completed`,
      body: "The review period ended, so the order was completed automatically.",
    });
    changed = true;
  }
  return changed;
}

/** The database with every overdue delivery completed. */
function readOrdersDb(): Database {
  const db = readDb();
  const now = new Date();
  const hasDue = db.orders.some(
    (order) =>
      order.status === "DELIVERED" &&
      order.deliveredAt !== null &&
      getAutoCompleteAt(order.deliveredAt, db.settings.autoCompleteHours) <= now
  );
  if (!hasDue) return db;
  return updateDb((draft) => {
    completeDueOrders(draft, now);
    return draft;
  });
}

export async function listOrders(): Promise<Order[]> {
  await latency();
  const db = readOrdersDb();
  const user = requireCurrentUser(db);
  return visibleOrders(db, user).map((order) => toVisibleOrder(order, user));
}

export async function getOrder(orderId: number): Promise<Order> {
  await latency();
  const db = readOrdersDb();
  const user = requireCurrentUser(db);
  return toVisibleOrder(findVisibleOrder(db, user, orderId), user);
}

/** Completed orders, the basis of the payout report. Platform admin only. */
export async function listPayoutOrders(): Promise<Order[]> {
  await latency();
  const db = readOrdersDb();
  const user = requireCurrentUser(db);
  if (user.userRole !== "admin") throw UNAUTHORIZED();
  return db.orders.filter((order) => order.status === "COMPLETED");
}

/** An order's activity log, oldest first. Payout entries are for platform staff only. */
export async function listOrderEvents(orderId: number): Promise<OrderEvent[]> {
  await latency();
  const db = readOrdersDb();
  const user = requireCurrentUser(db);
  findVisibleOrder(db, user, orderId);
  return db.orderEvents
    .filter((event) => event.orderId === orderId)
    .filter((event) => event.type !== "payout_updated" || isPlatformRole(user.userRole))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function findLabPatient(db: Database, labId: string, patientId: string): Patient {
  const patient = db.patients.find(
    (candidate) => candidate._id === patientId && candidate.labId === labId
  );
  if (!patient) throw new ApiError("VALIDATION", "Patient not found");
  return patient;
}

function findLabDentist(db: Database, labId: string, dentistId: string): Dentist {
  const dentist = db.dentists.find(
    (candidate) => candidate._id === dentistId && candidate.labId === labId
  );
  if (!dentist) throw new ApiError("VALIDATION", "Dentist not found");
  return dentist;
}

function toPrescriptionDetails(patient: Patient, dentist: Dentist): PrescriptionDetails {
  return {
    doctorName: dentist.name,
    patientFirstName: patient.firstName,
    patientLastName: patient.lastName,
  };
}

/** Looks each drafted service up in the catalogue and attaches its current name and price. */
function resolveServices(db: Database, drafts: ServiceDraft[]): ServiceDetail[] {
  const targets = new Set<number>();
  return drafts.map((draft) => {
    const product = db.products.find((candidate) => candidate._id === draft.productId);
    if (!product || !product.active) {
      throw new ApiError("VALIDATION", "This service is not available");
    }
    if ((product.unit === "arch") !== isArchCode(draft.teethName)) {
      throw new ApiError("VALIDATION", `${product.name} is ordered per ${product.unit}`);
    }
    if (targets.has(draft.teethName)) {
      throw new ApiError("VALIDATION", "Only one service can be ordered per tooth or arch");
    }
    targets.add(draft.teethName);
    return {
      ...draft,
      serviceName: product.key,
      productName: product.name,
      unitPrice: product.unitPrice,
      detailForm: product.detailForm,
    };
  });
}

/** What an order would cost right now, from the stored catalogue and settings. */
export function quoteDraft(db: Database, draft: OrderDraft): OrderQuote {
  return getOrderQuote(
    resolveServices(db, draft.serviceDetails),
    draft.priority,
    db.settings.rushFeePercent
  );
}

/**
 * Everything that must hold before a draft may be paid for. Called before the
 * card is charged, and again when the order is stored.
 */
/**
 * Tooth details describe ordered teeth: every entry names a tooth or arch of the
 * order, and each tooth has one entry per list at most.
 */
function assertDetailsMatchServices(
  services: readonly { teethName: number }[],
  detailLists: readonly (readonly { teethName: number }[])[]
): void {
  const ordered = new Set(services.map((service) => service.teethName));
  for (const details of detailLists) {
    const seen = new Set<number>();
    for (const { teethName } of details) {
      if (!ordered.has(teethName)) {
        throw new ApiError("VALIDATION", "Details were sent for a tooth that is not ordered");
      }
      if (seen.has(teethName)) {
        throw new ApiError("VALIDATION", "Only one set of details can be stored per tooth");
      }
      seen.add(teethName);
    }
  }
}

export function assertOrderable(db: Database, user: User, draft: OrderDraft): void {
  if (!canPlaceOrders(user.userRole)) throw UNAUTHORIZED();
  assertOrderAllowed(db, user);

  const labId = getLabId(user);
  findLabPatient(db, labId, draft.patientId);
  findLabDentist(db, labId, draft.dentistId);
  assertDetailsMatchServices(draft.serviceDetails, [draft.crownAndBridged, draft.dentalImplant]);

  const turnaround = getTurnaroundDays(
    draft.serviceDetails.map((service) => service.productId),
    db.products,
    draft.priority
  );
  if (draft.dueDate < getEarliestDueDate(turnaround, new Date())) {
    throw new ApiError("VALIDATION", "The due date is earlier than the lab can deliver");
  }
  if (quoteDraft(db, draft).total <= 0) {
    throw new ApiError("VALIDATION", "The order total must be greater than zero");
  }
  if (!pickServiceLab(db).hasCapacity) {
    throw new ApiError("NO_CAPACITY", "No service lab has capacity for another order");
  }
}

/** Stores a paid order. Called by the checkout once the payment went through. */
export function insertOrder(
  db: Database,
  user: User,
  draftInput: OrderDraft,
  payment: Pick<PaymentInfo, "last4" | "transactionId">
): Order {
  const draft = orderDraftSchema.parse(draftInput);
  assertOrderable(db, user, draft);

  const labId = getLabId(user);
  const serviceDetails = resolveServices(db, draft.serviceDetails);
  const quote = getOrderQuote(serviceDetails, draft.priority, db.settings.rushFeePercent);
  const specification = db.specifications.find(
    (candidate) => candidate._id === draft.labSpecificationId && candidate.labId === labId
  );
  const now = new Date().toISOString();

  const order: Order = {
    _id: createId(),
    orderId: db.counters.orderId++,
    status: "ASSIGNED",
    createdAt: now,
    updatedAt: now,
    userId: user._id,
    userName: user.userRole,
    labId,
    serviceId: pickServiceLab(db).serviceLabId ?? "",
    patientId: draft.patientId,
    dentistId: draft.dentistId,
    prescriptionDetails: toPrescriptionDetails(
      findLabPatient(db, labId, draft.patientId),
      findLabDentist(db, labId, draft.dentistId)
    ),
    prescriptionComments: draft.prescriptionComments,
    labSpecification: specification?.title ?? "",
    labDescription: specification?.description ?? "",
    files: draft.files,
    dueDate: draft.dueDate,
    priority: draft.priority,
    shipping: { method: draft.shippingMethod, carrier: "", trackingNumber: "", shippedAt: null },
    paymentInfo: {
      ...payment,
      subtotal: quote.subtotal,
      rushFee: quote.rushFee,
      amount: quote.total,
      currency: db.settings.currency,
      email: user.emailAddress,
      paidAt: now,
      refundId: null,
      refundedAt: null,
    },
    payout: { status: "unpaid", paidAt: null },
    deliveredAt: null,
    completedAt: null,
    cancelledAt: null,
    cancelReason: "",
    serviceDetails,
    crownAndBridged: draft.crownAndBridged,
    dentalImplant: draft.dentalImplant,
  };

  db.orders.push(order);
  recordEvent(db, order, "created", user, { toStatus: "ASSIGNED" });
  notifyOrderParties(db, order, user._id, {
    type: "order_created",
    title: `New order #${order.orderId}`,
    body:
      order.priority === "rush"
        ? `A rush order is due on ${order.dueDate}.`
        : `A new order is due on ${order.dueDate}.`,
  });
  return order;
}

export async function updateOrderStatus(
  orderId: number,
  input: UpdateOrderStatusInput
): Promise<Order> {
  await latency();
  const { status, carrier = "", trackingNumber = "" } = updateOrderStatusSchema.parse(input);

  return updateDb((db) => {
    completeDueOrders(db, new Date());
    const user = requireCurrentUser(db);
    const order = findVisibleOrder(db, user, orderId);
    const messages = db.messages
      .filter((message) => message.orderId === orderId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const allowed = getAllowedStatuses({ status: order.status, messages, role: user.userRole });
    if (!allowed.includes(status)) {
      throw new ApiError(
        "INVALID_TRANSITION",
        `An order cannot go from ${order.status} to ${status} here`
      );
    }

    const previous = order.status;
    const now = new Date().toISOString();

    if (status === "DELIVERED") {
      if (order.shipping.method === "courier" && (!carrier || !trackingNumber)) {
        throw new ApiError("VALIDATION", "Carrier and tracking number are required");
      }
      order.deliveredAt = now;
      order.shipping = { ...order.shipping, carrier, trackingNumber, shippedAt: now };
      recordEvent(db, order, "shipped", user, {
        note: order.shipping.method === "courier" ? `${carrier} ${trackingNumber}` : undefined,
      });
    } else if (previous === "DELIVERED" && status !== "COMPLETED") {
      // Declined work is delivered again later; accepted work keeps its delivery time.
      order.deliveredAt = null;
    }

    order.completedAt = status === "COMPLETED" ? now : null;
    // Work that is reopened has to be accepted, and paid out, again.
    if (previous === "COMPLETED") order.payout = { status: "unpaid", paidAt: null };

    order.status = status;
    order.updatedAt = now;
    recordEvent(db, order, "status_changed", user, { fromStatus: previous, toStatus: status });
    notifyOrderParties(db, order, user._id, {
      type: "status_changed",
      title: `Order #${order.orderId} is now ${status}`,
      body: `The status changed from ${previous} to ${status}.`,
    });
    return toVisibleOrder(order, user);
  });
}

export async function updateOrderDetails(
  orderId: number,
  input: UpdateOrderDetailsInput
): Promise<Order> {
  await latency();
  const data = updateOrderDetailsSchema.parse(input);

  return updateDb((db) => {
    completeDueOrders(db, new Date());
    const user = requireCurrentUser(db);
    if (!canPlaceOrders(user.userRole)) throw UNAUTHORIZED();
    const order = findVisibleOrder(db, user, orderId);
    if (order.status === "COMPLETED" || order.status === "CANCELLED") {
      throw new ApiError("VALIDATION", "A finished order cannot be edited");
    }
    assertDetailsMatchServices(order.serviceDetails, [data.crownAndBridged, data.dentalImplant]);

    order.patientId = data.patientId;
    order.dentistId = data.dentistId;
    order.prescriptionDetails = toPrescriptionDetails(
      findLabPatient(db, order.labId, data.patientId),
      findLabDentist(db, order.labId, data.dentistId)
    );
    order.crownAndBridged = data.crownAndBridged;
    order.dentalImplant = data.dentalImplant;
    order.updatedAt = new Date().toISOString();
    recordEvent(db, order, "details_updated", user);
    return toVisibleOrder(order, user);
  });
}

/** Cancels an order: the payment is refunded and the order stays on record as cancelled. */
export async function cancelOrder(orderId: number, input: CancelOrderInput): Promise<Order> {
  await latency(600);
  const { reason } = cancelOrderSchema.parse(input);

  return updateDb((db) => {
    completeDueOrders(db, new Date());
    const user = requireCurrentUser(db);
    if (!isPlatformRole(user.userRole)) throw UNAUTHORIZED();
    const order = findVisibleOrder(db, user, orderId);
    if (order.status === "COMPLETED" || order.status === "CANCELLED") {
      throw new ApiError("INVALID_TRANSITION", `A ${order.status} order cannot be cancelled`);
    }

    const previous = order.status;
    const now = new Date().toISOString();
    order.status = "CANCELLED";
    order.cancelledAt = now;
    order.cancelReason = reason;
    order.deliveredAt = null;
    order.updatedAt = now;
    order.paymentInfo = {
      ...order.paymentInfo,
      refundId: `re_mock_${createId()}`,
      refundedAt: now,
    };
    recordEvent(db, order, "cancelled", user, {
      fromStatus: previous,
      toStatus: "CANCELLED",
      note: reason,
    });
    notifyOrderParties(db, order, user._id, {
      type: "order_cancelled",
      title: `Order #${order.orderId} was cancelled`,
      body: "The order was cancelled and the payment refunded.",
    });
    return order;
  });
}

/** Records whether the service lab has been paid for a completed order. Platform admin only. */
export async function setPayoutStatus(orderId: number, status: PayoutStatus): Promise<Order> {
  await latency();
  const next = payoutStatusSchema.parse(status);

  return updateDb((db) => {
    completeDueOrders(db, new Date());
    const user = requireCurrentUser(db);
    if (user.userRole !== "admin") throw UNAUTHORIZED();
    const order = findVisibleOrder(db, user, orderId);
    if (order.status !== "COMPLETED") {
      throw new ApiError("VALIDATION", "Only completed orders are paid out");
    }
    order.payout = { status: next, paidAt: next === "paid" ? new Date().toISOString() : null };
    recordEvent(db, order, "payout_updated", user, { note: next });
    return order;
  });
}
