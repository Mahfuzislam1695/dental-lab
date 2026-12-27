import type { Database } from "@/lib/mock/db";
import { createId } from "@/lib/mock/id";
import type { AuditAction } from "@/types/audit";
import type { User } from "@/types/user";

/** The newest entries kept; browser storage has no room for an endless log. */
const MAX_AUDIT_LOGS = 1000;

interface AuditTarget {
  /** What the action was done to, e.g. `user`, `order`. */
  type: string;
  id: string;
}

/**
 * Appends an entry to the audit log. `actor` is `null` when nobody was signed
 * in, e.g. for a failed sign-in. The summary must not name a patient.
 */
export function recordAudit(
  db: Database,
  actor: Pick<User, "_id" | "userRole" | "firstName"> | null,
  action: AuditAction,
  target: AuditTarget,
  summary: string
): void {
  db.auditLogs.push({
    _id: createId(),
    action,
    actorId: actor?._id ?? null,
    actorRole: actor?.userRole ?? null,
    actorName: actor?.firstName ?? "",
    entityType: target.type,
    entityId: target.id,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > MAX_AUDIT_LOGS) {
    db.auditLogs = db.auditLogs.slice(-MAX_AUDIT_LOGS);
  }
}
