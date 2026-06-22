import type { JobStatus, WorkflowAction } from "@/lib/domain";

export interface WorkflowTransition {
  action: WorkflowAction;
  label: string;
  // Statuses from which the action is allowed.
  from: JobStatus[];
  // Resulting status after a successful transition.
  to: JobStatus;
  // When true, the QC engine must pass (no errors) for this action before the
  // transition is applied. QC rules are scoped to the action via `appliesTo`.
  requiresQc: boolean;
}

// The complete, declarative workflow definition. Adding a transition here is
// the only change needed to extend the workflow.
export const TRANSITIONS: Record<WorkflowAction, WorkflowTransition> = {
  SUBMIT_FOR_MEASUREMENTS: {
    action: "SUBMIT_FOR_MEASUREMENTS",
    label: "Submit for measurements",
    from: ["DRAFT", "CORRECTIONS_REQUIRED"],
    to: "WAITING_MEASUREMENTS",
    requiresQc: true,
  },
  SUBMIT_FOR_REVIEW: {
    action: "SUBMIT_FOR_REVIEW",
    label: "Submit for review",
    from: ["WAITING_MEASUREMENTS", "CORRECTIONS_REQUIRED", "DRAFT"],
    to: "WAITING_REVIEW",
    requiresQc: true,
  },
  REQUEST_CORRECTIONS: {
    action: "REQUEST_CORRECTIONS",
    label: "Request corrections",
    from: ["WAITING_REVIEW"],
    to: "CORRECTIONS_REQUIRED",
    requiresQc: false,
  },
  APPROVE: {
    action: "APPROVE",
    label: "Approve",
    from: ["WAITING_REVIEW"],
    to: "APPROVED",
    requiresQc: true,
  },
  MARK_SIGNED: {
    action: "MARK_SIGNED",
    label: "Mark signed",
    from: ["APPROVED"],
    to: "SIGNED",
    requiresQc: true,
  },
  MARK_SUBMITTED: {
    action: "MARK_SUBMITTED",
    label: "Mark submitted",
    from: ["SIGNED"],
    to: "SUBMITTED",
    requiresQc: true,
  },
  MARK_COMPLETED: {
    action: "MARK_COMPLETED",
    label: "Mark completed",
    from: ["SUBMITTED"],
    to: "COMPLETED",
    requiresQc: false,
  },
  ARCHIVE: {
    action: "ARCHIVE",
    label: "Archive",
    from: [
      "DRAFT",
      "WAITING_MEASUREMENTS",
      "WAITING_REVIEW",
      "CORRECTIONS_REQUIRED",
      "APPROVED",
      "SIGNED",
      "SUBMITTED",
      "COMPLETED",
    ],
    to: "ARCHIVED",
    requiresQc: false,
  },
};

/** Returns true if the action is permitted from the given current status. */
export function canTransition(
  status: JobStatus,
  action: WorkflowAction,
): boolean {
  return TRANSITIONS[action]?.from.includes(status) ?? false;
}

/** Returns the resulting status, or throws if the transition is not allowed. */
export function applyTransition(
  status: JobStatus,
  action: WorkflowAction,
): JobStatus {
  const transition = TRANSITIONS[action];
  if (!transition) throw new Error(`Unknown workflow action: ${action}`);
  if (!transition.from.includes(status)) {
    throw new Error(
      `Action ${action} is not allowed from status ${status}`,
    );
  }
  return transition.to;
}

/** All actions currently available from a given status. */
export function availableActions(status: JobStatus): WorkflowTransition[] {
  return Object.values(TRANSITIONS).filter((t) => t.from.includes(status));
}
