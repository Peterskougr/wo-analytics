import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { evaluateJob } from "@/lib/qc/engine";
import type { QcResult } from "@/lib/qc/rules";
import { TRANSITIONS } from "@/lib/workflow";
import type { WorkflowAction } from "@/lib/domain";
import { getJobWithRelations, toSnapshot } from "./job-service";

export interface WorkflowOutcome {
  ok: boolean;
  status?: string;
  qc?: QcResult;
  error?: string;
}

/**
 * Execute a workflow action against a job. Enforces the three guarantees the
 * spec requires for every action:
 *   1. the action is allowed from the job's current status,
 *   2. required QC validations pass (deterministic engine), and
 *   3. an audit log entry + a QcCheck snapshot are written, and the status is
 *      updated — all in a single transaction.
 */
export async function performWorkflowAction(
  jobId: string,
  action: WorkflowAction,
  userId: string | null,
): Promise<WorkflowOutcome> {
  const transition = TRANSITIONS[action];
  if (!transition) return { ok: false, error: `Unknown action: ${action}` };

  const job = await getJobWithRelations(jobId);
  if (!job) return { ok: false, error: "Job not found" };

  // 1. Status guard.
  if (!transition.from.includes(job.status)) {
    return {
      ok: false,
      error: `Cannot ${action} from status ${job.status}`,
    };
  }

  // 2. QC gate (scoped to this action).
  const qc = evaluateJob(toSnapshot(job), { action });
  if (transition.requiresQc && !qc.passed) {
    // Persist the failed check so the gate decision is auditable.
    await prisma.qcCheck.create({
      data: { jobId, passed: false, result: qc as object, context: action },
    });
    return { ok: false, qc, error: "QC validation failed" };
  }

  // 3. Apply transition + write audit + QC snapshot atomically.
  const previousStatus = job.status;
  await prisma.$transaction([
    prisma.job.update({ where: { id: jobId }, data: { status: transition.to } }),
    prisma.qcCheck.create({
      data: { jobId, passed: qc.passed, result: qc as object, context: action },
    }),
    prisma.auditLog.create({
      data: {
        userId,
        jobId,
        action: `WORKFLOW_${action}`,
        entityType: "Job",
        entityId: jobId,
        oldValue: { status: previousStatus },
        newValue: { status: transition.to },
      },
    }),
  ]);

  return { ok: true, status: transition.to, qc };
}
