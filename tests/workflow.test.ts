import { describe, it, expect } from "vitest";
import { canTransition, applyTransition, availableActions } from "@/lib/workflow";

describe("Workflow transitions", () => {
  it("allows SUBMIT_FOR_REVIEW from WAITING_MEASUREMENTS", () => {
    expect(canTransition("WAITING_MEASUREMENTS", "SUBMIT_FOR_REVIEW")).toBe(true);
    expect(applyTransition("WAITING_MEASUREMENTS", "SUBMIT_FOR_REVIEW")).toBe("WAITING_REVIEW");
  });

  it("rejects APPROVE from DRAFT", () => {
    expect(canTransition("DRAFT", "APPROVE")).toBe(false);
    expect(() => applyTransition("DRAFT", "APPROVE")).toThrow();
  });

  it("APPROVE moves WAITING_REVIEW -> APPROVED", () => {
    expect(applyTransition("WAITING_REVIEW", "APPROVE")).toBe("APPROVED");
  });

  it("REQUEST_CORRECTIONS moves WAITING_REVIEW -> CORRECTIONS_REQUIRED", () => {
    expect(applyTransition("WAITING_REVIEW", "REQUEST_CORRECTIONS")).toBe("CORRECTIONS_REQUIRED");
  });

  it("follows the full happy path to COMPLETED", () => {
    let status = applyTransition("DRAFT", "SUBMIT_FOR_MEASUREMENTS");
    expect(status).toBe("WAITING_MEASUREMENTS");
    status = applyTransition(status, "SUBMIT_FOR_REVIEW");
    expect(status).toBe("WAITING_REVIEW");
    status = applyTransition(status, "APPROVE");
    expect(status).toBe("APPROVED");
    status = applyTransition(status, "MARK_SIGNED");
    expect(status).toBe("SIGNED");
    status = applyTransition(status, "MARK_SUBMITTED");
    expect(status).toBe("SUBMITTED");
    status = applyTransition(status, "MARK_COMPLETED");
    expect(status).toBe("COMPLETED");
  });

  it("can archive from almost any status", () => {
    expect(applyTransition("DRAFT", "ARCHIVE")).toBe("ARCHIVED");
    expect(applyTransition("COMPLETED", "ARCHIVE")).toBe("ARCHIVED");
  });

  it("cannot act on an ARCHIVED job", () => {
    expect(availableActions("ARCHIVED")).toHaveLength(0);
  });

  it("exposes only allowed actions per status", () => {
    const actions = availableActions("WAITING_REVIEW").map((a) => a.action);
    expect(actions).toContain("APPROVE");
    expect(actions).toContain("REQUEST_CORRECTIONS");
    expect(actions).not.toContain("MARK_COMPLETED");
  });
});
