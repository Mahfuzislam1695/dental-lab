import { endOfMonth, startOfMonth } from "date-fns";

import { DEFAULT_PLAN_ID } from "@/config/plans";
import { isOpenStatus } from "@/features/order-details/status/order-status";
import { ApiError } from "@/lib/api-error";
import { newAccountDefaults, type CreatedAccount } from "@/lib/mock/accounts";
import { recordAudit } from "@/lib/mock/audit";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { findUserOrThrow, isEmailTaken, requireCurrentUser, toPublicUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { createInvitation, removeAccountTraces } from "@/lib/mock/invitations";
import { latency } from "@/lib/mock/latency";
import { hasAccess, isPlatformRole, ROLE_LABELS } from "@/lib/roles";
import type { PlanId } from "@/types/billing";
import type { PublicUser, User } from "@/types/user";

import {
  createLabSchema,
  ownLabSchema,
  updateLabSchema,
  type CreateLabInput,
  type OwnLabInput,
  type UpdateLabInput,
} from "./schemas";

/** A lab account with its free capacity worked out from open orders. */
export type Lab = PublicUser;

export interface ServiceCapacity {
  /** False when no active service lab has room for another order. */
  hasCapacity: boolean;
  /** The service lab with the most free capacity, which receives the next order. */
  serviceLabId: string | null;
}

function isLab(user: User): boolean {
  return user.lab === true;
}

/** Service labs lose one unit of capacity for every order they are still working on. */
function withAvailableCapacity(db: Database, user: User): Lab {
  const lab = toPublicUser(user);
  if (user.userRole !== "serviceAdmin" || user.labCapacity === undefined) return lab;
  const openOrders = db.orders.filter(
    (order) => order.serviceId === user._id && isOpenStatus(order.status)
  ).length;
  return { ...lab, availableCapacity: Math.max(0, user.labCapacity - openOrders) };
}

function requirePlatformAdmin(db: Database): User {
  const me = requireCurrentUser(db);
  if (me.userRole !== "admin") throw new ApiError("UNAUTHORIZED", "You are not authorized");
  return me;
}

function parseCapacity(value: string): number | undefined {
  return value === "" ? undefined : Number(value);
}

/** Every lab with its contact details and free capacity. Platform staff only. */
export async function listLabs(): Promise<Lab[]> {
  await latency();
  const db = readDb();
  if (!isPlatformRole(requireCurrentUser(db).userRole)) {
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return db.users.filter(isLab).map((user) => withAvailableCapacity(db, user));
}

export async function getLab(id: string): Promise<Lab> {
  await latency();
  const db = readDb();
  requirePlatformAdmin(db);
  const user = findUserOrThrow(db, id);
  if (!isLab(user)) throw new ApiError("NOT_FOUND", "Lab not found");
  return withAvailableCapacity(db, user);
}

/** Adds the subscription every lab account has, on the given plan. */
export function startSubscription(db: Database, labId: string, planId: PlanId): void {
  const now = new Date();
  db.subscriptions.push({
    _id: createId(),
    labId,
    planId,
    status: "active",
    pastDueSince: null,
    startedAt: now.toISOString(),
    currentPeriodStart: startOfMonth(now).toISOString(),
    currentPeriodEnd: endOfMonth(now).toISOString(),
  });
}

/**
 * Creates a lab account. It has no password: the lab chooses one through the
 * invitation that is sent to its address.
 */
export async function createLab(input: CreateLabInput): Promise<CreatedAccount<Lab>> {
  await latency();
  const { labCapacity, ...data } = createLabSchema.parse(input);
  return updateDb((db) => {
    const me = requirePlatformAdmin(db);
    if (isEmailTaken(db, data.emailAddress)) {
      throw new ApiError("DUPLICATE_EMAIL", "Lab Email already exist");
    }
    const user: User = {
      ...data,
      ...newAccountDefaults(true),
      _id: createId(),
      userId: db.counters.userId++,
      password: "",
      lab: true,
      labCapacity: data.userRole === "serviceAdmin" ? parseCapacity(labCapacity) : undefined,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    startSubscription(db, user._id, DEFAULT_PLAN_ID);
    recordAudit(
      db,
      me,
      "lab.created",
      { type: "lab", id: user._id },
      `Created ${user.firstName} (${ROLE_LABELS[user.userRole]})`
    );
    return { account: withAvailableCapacity(db, user), invitation: createInvitation(db, user) };
  });
}

export async function updateLab(id: string, input: UpdateLabInput): Promise<Lab> {
  await latency();
  const { labCapacity, userRole, ...data } = updateLabSchema.parse(input);
  return updateDb((db) => {
    const me = requirePlatformAdmin(db);
    const user = findUserOrThrow(db, id);
    if (!isLab(user)) throw new ApiError("NOT_FOUND", "Lab not found");
    if (isEmailTaken(db, data.emailAddress, id)) {
      throw new ApiError("DUPLICATE_EMAIL", "Lab Email already exist");
    }
    Object.assign(user, data);
    if (user.userRole === "serviceAdmin") user.labCapacity = parseCapacity(labCapacity);
    recordAudit(
      db,
      me,
      "lab.updated",
      { type: "lab", id: user._id },
      `Updated ${user.firstName} (${user.status === "ACTIVE" ? "active" : "inactive"})`
    );
    return withAvailableCapacity(db, user);
  });
}

/**
 * Removes a lab with its employees and records for good. Only a lab without
 * orders and invoices can go; one with history is deactivated instead, so the
 * orders and the money stay traceable.
 */
export async function deleteLab(id: string): Promise<void> {
  await latency();
  updateDb((db) => {
    const me = requirePlatformAdmin(db);
    const lab = findUserOrThrow(db, id);
    if (!isLab(lab)) throw new ApiError("NOT_FOUND", "Lab not found");
    const hasHistory =
      db.orders.some((order) => order.labId === id || order.serviceId === id) ||
      db.invoices.some((invoice) => invoice.labId === id);
    if (hasHistory) {
      throw new ApiError("IN_USE", "A lab with orders or invoices can only be deactivated");
    }
    const memberIds = db.users
      .filter((user) => user._id === id || user.createId === id)
      .map((user) => user._id);
    db.users = db.users.filter((user) => !memberIds.includes(user._id));
    for (const memberId of memberIds) removeAccountTraces(db, memberId);
    db.patients = db.patients.filter((patient) => patient.labId !== id);
    db.dentists = db.dentists.filter((dentist) => dentist.labId !== id);
    db.specifications = db.specifications.filter((specification) => specification.labId !== id);
    db.subscriptions = db.subscriptions.filter((subscription) => subscription.labId !== id);
    db.paymentMethods = db.paymentMethods.filter((method) => method.labId !== id);
    recordAudit(db, me, "lab.deleted", { type: "lab", id }, `Deleted ${lab.firstName}`);
  });
}

/** A lab admin updating the details of their own lab. */
export async function updateOwnLab(input: OwnLabInput): Promise<Lab> {
  await latency();
  const data = ownLabSchema.parse(input);
  return updateDb((db) => {
    const me = requireCurrentUser(db);
    // Employees have no lab record of their own.
    if (!hasAccess(me.userRole, "admin")) {
      throw new ApiError("UNAUTHORIZED", "You are not authorized");
    }
    if (isEmailTaken(db, data.emailAddress, me._id)) {
      throw new ApiError("DUPLICATE_EMAIL", "Lab Email already exist");
    }
    // A new address has to be confirmed again before it is trusted for payments.
    if (data.emailAddress.toLowerCase() !== me.emailAddress.toLowerCase()) {
      me.emailVerified = false;
    }
    Object.assign(me, data);
    return withAvailableCapacity(db, me);
  });
}

/**
 * Name and free capacity of an active service lab, or `undefined` when `labId`
 * is not one. Used where an order is given to a particular lab.
 */
export function getServiceLabCapacity(
  db: Database,
  labId: string
): { name: string; availableCapacity: number } | undefined {
  const lab = db.users.find(
    (user) =>
      user._id === labId &&
      user.userRole === "serviceAdmin" &&
      isLab(user) &&
      user.status === "ACTIVE"
  );
  if (!lab) return undefined;
  return {
    name: lab.firstName,
    availableCapacity: withAvailableCapacity(db, lab).availableCapacity ?? 0,
  };
}

/** Picks the service lab that should receive the next order. */
export function pickServiceLab(db: Database): ServiceCapacity {
  const candidates = db.users
    .filter((user) => user.userRole === "serviceAdmin" && isLab(user) && user.status === "ACTIVE")
    .map((user) => withAvailableCapacity(db, user))
    .sort((a, b) => (b.availableCapacity ?? 0) - (a.availableCapacity ?? 0));
  const best = candidates.at(0);
  return {
    hasCapacity: (best?.availableCapacity ?? 0) > 0,
    serviceLabId: best?._id ?? null,
  };
}
