import { ApiError } from "@/lib/api-error";
import { readDb, updateDb } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { createId } from "@/lib/mock/id";
import { latency } from "@/lib/mock/latency";
import { isPlatformRole } from "@/lib/roles";
import type { ContactMessage } from "@/types/contact";

import { contactSchema, type ContactInput } from "./schemas";

/** The newest messages kept; browser storage has no room for an endless inbox. */
const MAX_CONTACT_MESSAGES = 200;

/** Sends a message to the platform team through the public contact form. */
export async function sendContactMessage(input: ContactInput): Promise<void> {
  await latency();
  const data = contactSchema.parse(input);
  updateDb((db) => {
    db.contactMessages.push({ ...data, _id: createId(), createdAt: new Date().toISOString() });
    db.contactMessages = db.contactMessages.slice(-MAX_CONTACT_MESSAGES);
  });
}

/** Messages from the contact form, newest first. Platform staff only. */
export async function listContactMessages(): Promise<ContactMessage[]> {
  await latency();
  const db = readDb();
  if (!isPlatformRole(requireCurrentUser(db).userRole)) {
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return [...db.contactMessages].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Removes a message that has been dealt with. Platform staff only. */
export async function deleteContactMessage(id: string): Promise<void> {
  await latency();
  updateDb((db) => {
    if (!isPlatformRole(requireCurrentUser(db).userRole)) {
      throw new ApiError("UNAUTHORIZED", "You are not authorized");
    }
    db.contactMessages = db.contactMessages.filter((message) => message._id !== id);
  });
}
