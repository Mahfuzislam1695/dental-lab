import { ApiError } from "@/lib/api-error";
import { createSeed } from "@/lib/mock/seed";
import type { AuditLog } from "@/types/audit";
import type { Invoice, PaymentMethod, Plan, Subscription } from "@/types/billing";
import type { ContactMessage } from "@/types/contact";
import type { Dentist } from "@/types/dentist";
import type { Message } from "@/types/message";
import type { Notification } from "@/types/notification";
import type { Order } from "@/types/order";
import type { OrderEvent } from "@/types/order-event";
import type { Patient } from "@/types/patient";
import type { Product } from "@/types/product";
import type { Session } from "@/types/session";
import type { Settings } from "@/types/settings";
import type { Specification } from "@/types/specification";
import type { User } from "@/types/user";

/**
 * A one-time link sent by email: a password reset, an invitation to a new
 * account, or the confirmation of an email address.
 */
export interface ResetToken {
  token: string;
  userId: string;
  expiresAt: string;
  usedAt: string | null;
}

export interface Database {
  users: User[];
  orders: Order[];
  messages: Message[];
  specifications: Specification[];
  products: Product[];
  patients: Patient[];
  dentists: Dentist[];
  orderEvents: OrderEvent[];
  notifications: Notification[];
  subscriptions: Subscription[];
  invoices: Invoice[];
  resetTokens: ResetToken[];
  /** Links that let an invited account choose its password. */
  invitations: ResetToken[];
  /** Links that confirm an email address. */
  emailTokens: ResetToken[];
  sessions: Session[];
  auditLogs: AuditLog[];
  plans: Plan[];
  /** The mock gateway remembers whether a saved card will fail, as a real one would find out. */
  paymentMethods: (PaymentMethod & { declines: boolean })[];
  contactMessages: ContactMessage[];
  /** Email addresses that signed up for the newsletter. */
  newsletter: string[];
  settings: Settings;
  counters: {
    orderId: number;
    userId: number;
    patientNo: number;
    invoiceNo: number;
  };
}

/** Bump the version whenever the stored shape changes; old data is then re-seeded. */
const STORAGE_KEY = "dental-lab:db:v3";
const RETIRED_KEYS = ["dental-lab:db:v1", "dental-lab:db:v2"];

const COLLECTIONS = [
  "users",
  "orders",
  "messages",
  "specifications",
  "products",
  "patients",
  "dentists",
  "orderEvents",
  "notifications",
  "subscriptions",
  "invoices",
  "resetTokens",
  "invitations",
  "emailTokens",
  "sessions",
  "auditLogs",
  "plans",
  "paymentMethods",
  "contactMessages",
  "newsletter",
] as const satisfies readonly (keyof Database)[];

function isDatabase(value: unknown): value is Database {
  if (typeof value !== "object" || value === null) return false;
  const db = value as Partial<Record<keyof Database, unknown>>;
  return (
    COLLECTIONS.every((name) => Array.isArray(db[name])) &&
    typeof db.settings === "object" &&
    db.settings !== null &&
    typeof db.counters === "object" &&
    db.counters !== null
  );
}

function persist(db: Database): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (error) {
    throw new ApiError(
      "STORAGE_FULL",
      `Browser storage is full: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/** Reads the whole database, seeding it on first use or when stored data is unreadable. */
export function readDb(): Database {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isDatabase(parsed)) return parsed;
    } catch (error) {
      console.warn("Stored demo data is corrupt and will be re-seeded.", error);
    }
  }
  for (const key of RETIRED_KEYS) localStorage.removeItem(key);
  const seeded = createSeed();
  persist(seeded);
  return seeded;
}

/**
 * Applies `mutate` to the database and saves it. The callback may mutate the
 * draft in place; whatever it returns is handed back to the caller.
 */
export function updateDb<TResult>(mutate: (db: Database) => TResult): TResult {
  const db = readDb();
  const result = mutate(db);
  persist(db);
  return result;
}

/** Discards all stored data and restores the demo seed. */
export function resetDb(): void {
  persist(createSeed());
}

/** True for a browser storage event that reports a change of the database by another tab. */
export function isDbStorageEvent(event: StorageEvent): boolean {
  return event.key === STORAGE_KEY;
}
