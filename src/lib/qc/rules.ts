import type { JobSnapshot } from "@/lib/domain";

export type Severity = "error" | "warning";

export interface QcFinding {
  rule: string;
  severity: Severity;
  message: string;
}

export interface QcResult {
  passed: boolean; // true when there are no error-severity findings
  errors: QcFinding[];
  warnings: QcFinding[];
}

// A rule is a pure function over a job snapshot. It returns a finding when the
// rule is violated, or null when it passes. `appliesTo` optionally scopes a
// rule to the workflow action(s) being attempted, so the same engine can be
// reused for "before review" vs "before approval" gating.
export interface QcRule {
  id: string;
  description: string;
  severity: Severity;
  // Workflow action gates this rule applies to. Undefined = evaluated always.
  appliesTo?: string[];
  evaluate: (job: JobSnapshot) => boolean; // true when the rule is SATISFIED
}

function isBlank(value: unknown): boolean {
  return value === null || value === undefined || String(value).trim() === "";
}

// --- Rule registry -----------------------------------------------------------
// Extensible: add a rule object here (or via registerRule) and it is picked up
// by the engine automatically. Rules are deterministic and auditable.

export const RULES: QcRule[] = [
  {
    id: "customer.name.required",
    description: "Customer name is required",
    severity: "error",
    evaluate: (job) => !isBlank(job.customer?.name),
  },
  {
    id: "customer.afm.required",
    description: "Customer AFM is required",
    severity: "error",
    evaluate: (job) => !isBlank(job.customer?.afm),
  },
  {
    id: "property.address.required",
    description: "Property address is required",
    severity: "error",
    evaluate: (job) => !isBlank(job.property?.address),
  },
  {
    id: "supply.number.required",
    description: "Supply number is required",
    severity: "error",
    evaluate: (job) => !isBlank(job.supply?.supplyNumber),
  },
  {
    id: "electrician.license.required",
    description: "Electrician license number is required",
    severity: "error",
    evaluate: (job) => !isBlank(job.electrician?.licenseNumber),
  },
  {
    id: "measurements.complete",
    description: "All measurement fields are required before review",
    severity: "error",
    appliesTo: ["SUBMIT_FOR_REVIEW", "APPROVE"],
    evaluate: (job) => {
      const m = job.measurement;
      if (!m) return false;
      return (
        !isBlank(m.groundResistanceOhm) &&
        !isBlank(m.insulationResistanceMohm) &&
        !isBlank(m.loopImpedanceOhm) &&
        !isBlank(m.rcdTripTimeMs) &&
        !isBlank(m.rcdTripCurrentMa) &&
        !isBlank(m.continuityResult)
      );
    },
  },
  {
    id: "measurements.continuity.pass",
    description: "Continuity result must be PASS before approval",
    severity: "error",
    appliesTo: ["APPROVE"],
    evaluate: (job) => job.measurement?.continuityResult === "PASS",
  },
  {
    id: "attachments.board_photo.required",
    description: "At least one board photo is required before approval",
    severity: "error",
    appliesTo: ["APPROVE"],
    evaluate: (job) => job.attachments.some((a) => a.type === "BOARD_PHOTO"),
  },
  {
    id: "documents.ude_pdf.required",
    description: "A generated ΥΔΕ declaration PDF is required before signing",
    severity: "error",
    appliesTo: ["MARK_SIGNED"],
    evaluate: (job) => job.documents.some((d) => d.type === "UDE_DECLARATION"),
  },
  {
    id: "attachments.signed_document.required",
    description: "A signed document is required before submission",
    severity: "error",
    appliesTo: ["MARK_SUBMITTED"],
    evaluate: (job) => job.attachments.some((a) => a.type === "SIGNED_DOCUMENT"),
  },
];

/** Append a custom rule to the registry (keeps the engine extensible). */
export function registerRule(rule: QcRule): void {
  if (RULES.some((r) => r.id === rule.id)) {
    throw new Error(`QC rule with id "${rule.id}" already registered`);
  }
  RULES.push(rule);
}
