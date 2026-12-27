import { ApiError } from "@/lib/api-error";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { canPlaceOrders, getLabId, isPlatformRole } from "@/lib/roles";
import type { Dentist } from "@/types/dentist";
import type { User } from "@/types/user";

import { dentistSchema, type DentistInput } from "./schemas";

/**
 * Dentists belong to the lab that places orders for them. Platform staff may
 * also read the dentists of another lab, to edit that lab's orders.
 */
function resolveLabId(user: User, requestedLabId?: string): string {
  if (!canPlaceOrders(user.userRole)) {
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return requestedLabId && isPlatformRole(user.userRole) ? requestedLabId : getLabId(user);
}

function findDentist(db: Database, user: User, id: string): Dentist {
  const dentist = db.dentists.find((candidate) => candidate._id === id);
  const allowed =
    dentist && (isPlatformRole(user.userRole) || dentist.labId === resolveLabId(user));
  if (!dentist || !allowed) throw new ApiError("NOT_FOUND", "Dentist not found");
  return dentist;
}

export async function listDentists(labId?: string): Promise<Dentist[]> {
  await latency();
  const db = readDb();
  const ownerId = resolveLabId(requireCurrentUser(db), labId);
  return db.dentists
    .filter((dentist) => dentist.labId === ownerId)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getDentist(id: string): Promise<Dentist> {
  await latency();
  const db = readDb();
  return findDentist(db, requireCurrentUser(db), id);
}

export async function createDentist(input: DentistInput): Promise<Dentist> {
  await latency();
  const data = dentistSchema.parse(input);
  return updateDb((db) => {
    const dentist: Dentist = {
      ...data,
      _id: createId(),
      labId: resolveLabId(requireCurrentUser(db)),
      createdAt: new Date().toISOString(),
    };
    db.dentists.push(dentist);
    return dentist;
  });
}

/** Changes a dentist. Orders placed for them follow the new name. */
export async function updateDentist(id: string, input: DentistInput): Promise<Dentist> {
  await latency();
  const data = dentistSchema.parse(input);
  return updateDb((db) => {
    const dentist = findDentist(db, requireCurrentUser(db), id);
    Object.assign(dentist, data);
    for (const order of db.orders) {
      if (order.dentistId !== id) continue;
      order.prescriptionDetails = { ...order.prescriptionDetails, doctorName: data.name };
    }
    return dentist;
  });
}

/** Removes a dentist for good. A dentist named on orders stays. */
export async function deleteDentist(id: string): Promise<void> {
  await latency();
  updateDb((db) => {
    const dentist = findDentist(db, requireCurrentUser(db), id);
    if (db.orders.some((order) => order.dentistId === id)) {
      throw new ApiError("IN_USE", "A dentist with orders cannot be deleted");
    }
    db.dentists = db.dentists.filter((candidate) => candidate !== dentist);
  });
}
