import { describe, it, expect } from "vitest";
import { evaluateJob } from "@/lib/qc/engine";
import { validJob } from "./fixtures";

describe("QC validation engine", () => {
  it("passes a complete, valid job", () => {
    const result = evaluateJob(validJob());
    expect(result.passed).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("flags a missing customer name", () => {
    const job = validJob();
    job.customer!.name = "";
    const result = evaluateJob(job);
    expect(result.passed).toBe(false);
    expect(result.errors.some((e) => e.rule === "customer.name.required")).toBe(true);
  });

  it("flags a missing customer AFM", () => {
    const job = validJob();
    job.customer!.afm = null;
    expect(evaluateJob(job).errors.some((e) => e.rule === "customer.afm.required")).toBe(true);
  });

  it("flags a missing property address", () => {
    const job = validJob();
    job.property!.address = "";
    expect(evaluateJob(job).errors.some((e) => e.rule === "property.address.required")).toBe(true);
  });

  it("flags a missing supply number", () => {
    const job = validJob();
    job.supply!.supplyNumber = "";
    expect(evaluateJob(job).errors.some((e) => e.rule === "supply.number.required")).toBe(true);
  });

  it("flags a missing electrician license number", () => {
    const job = validJob();
    job.electrician!.licenseNumber = null;
    expect(evaluateJob(job).errors.some((e) => e.rule === "electrician.license.required")).toBe(true);
  });

  it("requires all measurement fields before review", () => {
    const job = validJob();
    job.measurement!.loopImpedanceOhm = null;
    const result = evaluateJob(job, { action: "SUBMIT_FOR_REVIEW" });
    expect(result.errors.some((e) => e.rule === "measurements.complete")).toBe(true);
  });

  it("requires continuity PASS only when approving", () => {
    const job = validJob();
    job.measurement!.continuityResult = "FAIL";
    // Not gated outside APPROVE
    expect(evaluateJob(job, { action: "SUBMIT_FOR_REVIEW" }).errors.some((e) => e.rule === "measurements.continuity.pass")).toBe(false);
    // Gated on APPROVE
    expect(evaluateJob(job, { action: "APPROVE" }).errors.some((e) => e.rule === "measurements.continuity.pass")).toBe(true);
  });

  it("requires a board photo before approval", () => {
    const job = validJob();
    job.attachments = [];
    expect(evaluateJob(job, { action: "APPROVE" }).errors.some((e) => e.rule === "attachments.board_photo.required")).toBe(true);
  });

  it("requires a generated ΥΔΕ PDF before signing", () => {
    const job = validJob();
    job.documents = [];
    expect(evaluateJob(job, { action: "MARK_SIGNED" }).errors.some((e) => e.rule === "documents.ude_pdf.required")).toBe(true);
  });

  it("requires a signed document before submission", () => {
    const job = validJob();
    job.attachments = [{ type: "BOARD_PHOTO" }];
    expect(evaluateJob(job, { action: "MARK_SUBMITTED" }).errors.some((e) => e.rule === "attachments.signed_document.required")).toBe(true);
    job.attachments.push({ type: "SIGNED_DOCUMENT" });
    expect(evaluateJob(job, { action: "MARK_SUBMITTED" }).errors.some((e) => e.rule === "attachments.signed_document.required")).toBe(false);
  });

  it("is deterministic (same input -> same output)", () => {
    const a = evaluateJob(validJob());
    const b = evaluateJob(validJob());
    expect(a).toEqual(b);
  });
});
