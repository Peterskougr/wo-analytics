import { prisma } from "@/lib/prisma";

export interface AuditEntryInput {
  userId?: string | null;
  jobId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
}

export interface AuditEntry extends AuditEntryInput {
  oldValue: unknown;
  newValue: unknown;
  createdAt: Date;
}

/**
 * Pure builder for an audit entry. Normalises optional fields and stamps the
 * creation time. Extracted so audit construction is unit-testable without a DB.
 */
export function buildAuditEntry(
  input: AuditEntryInput,
  now: Date = new Date(),
): AuditEntry {
  return {
    userId: input.userId ?? null,
    jobId: input.jobId ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    oldValue: input.oldValue ?? null,
    newValue: input.newValue ?? null,
    createdAt: now,
  };
}

/** Persist an audit entry. Best-effort: never throws into the caller's flow. */
export async function recordAudit(input: AuditEntryInput): Promise<void> {
  const entry = buildAuditEntry(input);
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId,
        jobId: entry.jobId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        oldValue: entry.oldValue === null ? undefined : (entry.oldValue as object),
        newValue: entry.newValue === null ? undefined : (entry.newValue as object),
      },
    });
  } catch (err) {
    console.error("Failed to record audit log", err);
  }
}
