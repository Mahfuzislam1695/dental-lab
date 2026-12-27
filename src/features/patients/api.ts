import { ApiError } from "@/lib/api-error";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { canPlaceOrders, getLabId, isPlatformRole } from "@/lib/roles";
import type { Order } from "@/types/order";
import type { Patient } from "@/types/patient";
import type { User } from "@/types/user";

import { patientSchema, type PatientInput } from "./schemas";

/**
 * Patients belong to the lab that places orders for them. Platform staff may
 * also read the patients of another lab, to edit that lab's orders.
 */
function resolveLabId(user: User, requestedLabId?: string): string {
  if (!canPlaceOrders(user.userRole)) {
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return requestedLabId && isPlatformRole(user.userRole) ? requestedLabId : getLabId(user);
}

function findPatient(db: Database, user: User, id: string): Patient {
  const patient = db.patients.find((candidate) => candidate._id === id);
  const allowed =
    patient && (isPlatformRole(user.userRole) || patient.labId === resolveLabId(user));
  if (!patient || !allowed) throw new ApiError("NOT_FOUND", "Patient not found");
  return patient;
}

export async function listPatients(labId?: string): Promise<Patient[]> {
  await latency();
  const db = readDb();
  const ownerId = resolveLabId(requireCurrentUser(db), labId);
  return db.patients
    .filter((patient) => patient.labId === ownerId)
    .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
}

export interface PatientRecord {
  patient: Patient;
  /** The patient's orders, newest first. */
  orders: Order[];
}

/** A patient with the case history: every order placed for them. */
export async function getPatient(id: string): Promise<PatientRecord> {
  await latency();
  const db = readDb();
  const patient = findPatient(db, requireCurrentUser(db), id);
  return {
    patient,
    orders: db.orders
      .filter((order) => order.patientId === id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

export async function createPatient(input: PatientInput): Promise<Patient> {
  await latency();
  const data = patientSchema.parse(input);
  return updateDb((db) => {
    const patient: Patient = {
      ...data,
      _id: createId(),
      patientNo: db.counters.patientNo++,
      labId: resolveLabId(requireCurrentUser(db)),
      createdAt: new Date().toISOString(),
    };
    db.patients.push(patient);
    return patient;
  });
}

/** Changes a patient. Orders placed for them follow the new name. */
export async function updatePatient(id: string, input: PatientInput): Promise<Patient> {
  await latency();
  const data = patientSchema.parse(input);
  return updateDb((db) => {
    const patient = findPatient(db, requireCurrentUser(db), id);
    Object.assign(patient, data);
    for (const order of db.orders) {
      if (order.patientId !== id) continue;
      order.prescriptionDetails = {
        ...order.prescriptionDetails,
        patientFirstName: data.firstName,
        patientLastName: data.lastName,
      };
    }
    return patient;
  });
}

/**
 * Removes a patient for good. A patient with orders stays: the orders are the
 * case history and keep the patient's name.
 */
export async function deletePatient(id: string): Promise<void> {
  await latency();
  updateDb((db) => {
    const patient = findPatient(db, requireCurrentUser(db), id);
    if (db.orders.some((order) => order.patientId === id)) {
      throw new ApiError("IN_USE", "A patient with orders cannot be deleted");
    }
    db.patients = db.patients.filter((candidate) => candidate !== patient);
  });
}
