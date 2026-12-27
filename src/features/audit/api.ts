import { ApiError } from "@/lib/api-error";
import { readDb } from "@/lib/mock/db";
import { requireCurrentUser } from "@/lib/mock/guards";
import { latency } from "@/lib/mock/latency";
import type { AuditLog } from "@/types/audit";

/** The audit log, newest first. Platform admin only. */
export async function listAuditLogs(): Promise<AuditLog[]> {
  await latency();
  const db = readDb();
  if (requireCurrentUser(db).userRole !== "admin") {
    throw new ApiError("UNAUTHORIZED", "You are not authorized");
  }
  return [...db.auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
