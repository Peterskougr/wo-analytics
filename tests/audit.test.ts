import { describe, it, expect } from "vitest";
import { buildAuditEntry } from "@/lib/audit";

describe("Audit log creation", () => {
  it("builds a normalised entry with all fields", () => {
    const now = new Date("2026-06-22T10:00:00Z");
    const entry = buildAuditEntry(
      {
        userId: "u1",
        jobId: "j1",
        action: "WORKFLOW_APPROVE",
        entityType: "Job",
        entityId: "j1",
        oldValue: { status: "WAITING_REVIEW" },
        newValue: { status: "APPROVED" },
      },
      now,
    );
    expect(entry).toEqual({
      userId: "u1",
      jobId: "j1",
      action: "WORKFLOW_APPROVE",
      entityType: "Job",
      entityId: "j1",
      oldValue: { status: "WAITING_REVIEW" },
      newValue: { status: "APPROVED" },
      createdAt: now,
    });
  });

  it("defaults optional fields to null", () => {
    const entry = buildAuditEntry({ action: "CREATE", entityType: "Customer" });
    expect(entry.userId).toBeNull();
    expect(entry.jobId).toBeNull();
    expect(entry.entityId).toBeNull();
    expect(entry.oldValue).toBeNull();
    expect(entry.newValue).toBeNull();
    expect(entry.createdAt).toBeInstanceOf(Date);
  });
});
