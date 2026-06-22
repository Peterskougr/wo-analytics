// Shared domain types. Kept independent of the generated Prisma client so the
// pure business logic (QC engine, workflow, documents) is unit-testable in
// isolation and the enums have a single source of truth in the app layer.

export const JOB_STATUSES = [
  "DRAFT",
  "WAITING_MEASUREMENTS",
  "WAITING_REVIEW",
  "CORRECTIONS_REQUIRED",
  "APPROVED",
  "SIGNED",
  "SUBMITTED",
  "COMPLETED",
  "ARCHIVED",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const ROLES = ["ADMIN", "OPERATOR", "ELECTRICIAN", "REVIEWER"] as const;
export type Role = (typeof ROLES)[number];

export const PHASE_TYPES = ["SINGLE_PHASE", "THREE_PHASE"] as const;
export type PhaseType = (typeof PHASE_TYPES)[number];

export const CONTINUITY_RESULTS = ["PASS", "FAIL"] as const;
export type ContinuityResult = (typeof CONTINUITY_RESULTS)[number];

export const ATTACHMENT_TYPES = [
  "BOARD_PHOTO",
  "METER_PHOTO",
  "INSTRUMENT_PHOTO",
  "EXISTING_PLAN",
  "SIGNED_DOCUMENT",
] as const;
export type AttachmentType = (typeof ATTACHMENT_TYPES)[number];

export const DOCUMENT_TYPES = [
  "UDE_DECLARATION",
  "DELIVERY_REPORT",
  "INSPECTION_PROTOCOL",
  "COVER_PAGE",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const WORKFLOW_ACTIONS = [
  "SUBMIT_FOR_MEASUREMENTS",
  "SUBMIT_FOR_REVIEW",
  "REQUEST_CORRECTIONS",
  "APPROVE",
  "MARK_SIGNED",
  "MARK_SUBMITTED",
  "MARK_COMPLETED",
  "ARCHIVE",
] as const;
export type WorkflowAction = (typeof WORKFLOW_ACTIONS)[number];

// A normalised, framework-agnostic snapshot of a job and its relations. This is
// the single input shape consumed by the QC engine and document generator.
export interface JobSnapshot {
  id: string;
  reference: string;
  status: JobStatus;
  customer: {
    name?: string | null;
    afm?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
  property: {
    address?: string | null;
    city?: string | null;
    postalCode?: string | null;
    floor?: string | null;
    usageType?: string | null;
  } | null;
  supply: {
    supplyNumber?: string | null;
    phaseType?: PhaseType | null;
    powerKva?: number | null;
    meterNumber?: string | null;
  } | null;
  electrician: {
    name?: string | null;
    licenseNumber?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
  measurement: {
    groundResistanceOhm?: number | null;
    insulationResistanceMohm?: number | null;
    loopImpedanceOhm?: number | null;
    rcdTripTimeMs?: number | null;
    rcdTripCurrentMa?: number | null;
    continuityResult?: ContinuityResult | null;
    measurementNotes?: string | null;
  } | null;
  attachments: { type: AttachmentType }[];
  documents: { type: DocumentType }[];
}
