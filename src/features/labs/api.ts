import { endOfMonth, startOfMonth } from "date-fns";

import { DEFAULT_PLAN_ID } from "@/config/plans";
import { isOpenStatus } from "@/features/order-details/status/order-status";
import { ApiError } from "@/lib/api-error";
import {
  generateTemporaryPassword,
  newAccountDefaults,
  type CreatedAccount,
} from "@/lib/mock/accounts";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { findUserOrThrow, isEmailTaken, requireCurrentUser, toPublicUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { hasAccess, isPlatformRole } from "@/lib/roles";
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
    startedAt: now.toISOString(),
    currentPeriodStart: startOfMonth(now).toISOString(),
    currentPeriodEnd: endOfMonth(now).toISOString(),
  });
}

/**
 * Creates a lab account. It gets a temporary password, returned once, that has
 * to be replaced at the first sign-in.
 */
export async function createLab(input: CreateLabInput): Promise<CreatedAccount<Lab>> {
  await latency();
  const { labCapacity, ...data } = createLabSchema.parse(input);
  return updateDb((db) => {
    requirePlatformAdmin(db);
    if (isEmailTaken(db, data.emailAddress)) {
      throw new ApiError("DUPLICATE_EMAIL", "Lab Email already exist");
    }
    const temporaryPassword = generateTemporaryPassword();
    const user: User = {
      ...data,
      ...newAccountDefaults(false),
      _id: createId(),
      userId: db.counters.userId++,
      password: temporaryPassword,
      lab: true,
      labCapacity: data.userRole === "serviceAdmin" ? parseCapacity(labCapacity) : undefined,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    startSubscription(db, user._id, DEFAULT_PLAN_ID);
    return { account: withAvailableCapacity(db, user), temporaryPassword };
  });
}

export async function updateLab(id: string, input: UpdateLabInput): Promise<Lab> {
  await latency();
  const { labCapacity, userRole, ...data } = updateLabSchema.parse(input);
  return updateDb((db) => {
    requirePlatformAdmin(db);
    const user = findUserOrThrow(db, id);
    if (!isLab(user)) throw new ApiError("NOT_FOUND", "Lab not found");
    if (isEmailTaken(db, data.emailAddress, id)) {
      throw new ApiError("DUPLICATE_EMAIL", "Lab Email already exist");
    }
    Object.assign(user, data);
    if (user.userRole === "serviceAdmin") user.labCapacity = parseCapacity(labCapacity);
    return withAvailableCapacity(db, user);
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
    Object.assign(me, data);
    return withAvailableCapacity(db, me);
  });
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
