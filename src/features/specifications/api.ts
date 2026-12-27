import { ApiError } from "@/lib/api-error";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { canPlaceOrders, getLabId } from "@/lib/roles";
import type { Specification } from "@/types/specification";
import type { User } from "@/types/user";

import { specificationSchema, type SpecificationInput } from "./schemas";

/** Specifications belong to the labs that place orders; service labs have none. */
function requireSpecificationUser(db: Database): User {
  const user = requireCurrentUser(db);
  if (!canPlaceOrders(user.userRole)) {
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return user;
}

function findOwnSpecification(db: Database, labId: string, id: string): Specification {
  const specification = db.specifications.find(
    (candidate) => candidate._id === id && candidate.labId === labId
  );
  if (!specification) throw new ApiError("NOT_FOUND", "Specification not found");
  return specification;
}

function isTitleTaken(db: Database, labId: string, title: string, exceptId?: string): boolean {
  const normalized = title.toLowerCase();
  return db.specifications.some(
    (candidate) =>
      candidate.labId === labId &&
      candidate._id !== exceptId &&
      candidate.title.toLowerCase() === normalized
  );
}

/** Specifications of the signed-in user's lab. */
export async function listSpecifications(): Promise<Specification[]> {
  await latency();
  const db = readDb();
  const labId = getLabId(requireSpecificationUser(db));
  return db.specifications.filter((specification) => specification.labId === labId);
}

export async function getSpecification(id: string): Promise<Specification> {
  await latency();
  const db = readDb();
  return findOwnSpecification(db, getLabId(requireSpecificationUser(db)), id);
}

export async function createSpecification(input: SpecificationInput): Promise<Specification> {
  await latency();
  const data = specificationSchema.parse(input);
  return updateDb((db) => {
    const user = requireSpecificationUser(db);
    const labId = getLabId(user);
    if (isTitleTaken(db, labId, data.title)) {
      throw new ApiError("DUPLICATE_TITLE", "labId already exists");
    }
    const specification: Specification = {
      ...data,
      _id: createId(),
      labId,
      userId: user._id,
      userName: user.userRole,
      createdAt: new Date().toISOString(),
    };
    db.specifications.push(specification);
    return specification;
  });
}

export async function updateSpecification(
  id: string,
  input: SpecificationInput
): Promise<Specification> {
  await latency();
  const data = specificationSchema.parse(input);
  return updateDb((db) => {
    const labId = getLabId(requireSpecificationUser(db));
    const specification = findOwnSpecification(db, labId, id);
    if (isTitleTaken(db, labId, data.title, id)) {
      throw new ApiError("DUPLICATE_TITLE", "labId already exists");
    }
    Object.assign(specification, data);
    return specification;
  });
}

export async function deleteSpecification(id: string): Promise<void> {
  await latency();
  updateDb((db) => {
    const labId = getLabId(requireSpecificationUser(db));
    const specification = findOwnSpecification(db, labId, id);
    db.specifications = db.specifications.filter(
      (candidate) => candidate._id !== specification._id
    );
  });
}
