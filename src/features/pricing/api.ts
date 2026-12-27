import { ApiError } from "@/lib/api-error";
import { recordAudit } from "@/lib/mock/audit";
import { readDb, updateDb, type Database } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { toCents } from "@/lib/format";
import type { Product } from "@/types/product";
import type { User } from "@/types/user";

import { productSchema, type ProductInput } from "./schemas";

function requirePlatformAdmin(db: Database): User {
  const me = requireCurrentUser(db);
  if (me.userRole !== "admin") throw new ApiError("UNAUTHORIZED", "You are not authorized");
  return me;
}

/** `Night guard` → `night-guard`: the stable key of a new product. */
function toKey(name: string): string {
  return name
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}

function isNameTaken(db: Database, name: string, exceptId?: string): boolean {
  const normalized = name.trim().toLowerCase();
  return db.products.some(
    (product) => product._id !== exceptId && product.name.toLowerCase() === normalized
  );
}

function toProductFields({ unitPrice, turnaroundDays, ...fields }: ProductInput) {
  return { ...fields, unitPrice: toCents(unitPrice), turnaroundDays: Number(turnaroundDays) };
}

/** The service catalogue. Only the platform admin sees products that are switched off. */
export async function listProducts(): Promise<Product[]> {
  await latency();
  const db = readDb();
  const user = requireCurrentUser(db);
  return db.products.filter((product) => product.active || user.userRole === "admin");
}

export async function getProduct(id: string): Promise<Product> {
  await latency();
  const db = readDb();
  requirePlatformAdmin(db);
  const product = db.products.find((candidate) => candidate._id === id);
  if (!product) throw new ApiError("NOT_FOUND", "Service not found");
  return product;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  await latency();
  const data = productSchema.parse(input);
  return updateDb((db) => {
    const me = requirePlatformAdmin(db);
    if (isNameTaken(db, data.name)) {
      throw new ApiError("DUPLICATE_KEY", "A service with this name already exists");
    }
    const product: Product = {
      ...toProductFields(data),
      _id: createId(),
      key: toKey(data.name),
      createdAt: new Date().toISOString(),
    };
    db.products.push(product);
    recordAudit(
      db,
      me,
      "product.created",
      { type: "product", id: product._id },
      `Added the service ${product.name}`
    );
    return product;
  });
}

/** Changes a product. Orders already placed keep the name and price they were placed with. */
export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  await latency();
  const data = productSchema.parse(input);
  return updateDb((db) => {
    const me = requirePlatformAdmin(db);
    const product = db.products.find((candidate) => candidate._id === id);
    if (!product) throw new ApiError("NOT_FOUND", "Service not found");
    if (isNameTaken(db, data.name, id)) {
      throw new ApiError("DUPLICATE_KEY", "A service with this name already exists");
    }
    Object.assign(product, toProductFields(data));
    recordAudit(
      db,
      me,
      "product.updated",
      { type: "product", id: product._id },
      `Updated the service ${product.name}`
    );
    return product;
  });
}

/**
 * Removes a service for good. One that was ever ordered stays, because orders
 * refer to it; switch it off instead so it can no longer be ordered.
 */
export async function deleteProduct(id: string): Promise<void> {
  await latency();
  updateDb((db) => {
    const me = requirePlatformAdmin(db);
    const product = db.products.find((candidate) => candidate._id === id);
    if (!product) throw new ApiError("NOT_FOUND", "Service not found");
    const ordered = db.orders.some((order) =>
      order.serviceDetails.some((service) => service.productId === id)
    );
    if (ordered) {
      throw new ApiError("IN_USE", "A service that was ordered can only be switched off");
    }
    db.products = db.products.filter((candidate) => candidate !== product);
    recordAudit(
      db,
      me,
      "product.deleted",
      { type: "product", id },
      `Deleted the service ${product.name}`
    );
  });
}
